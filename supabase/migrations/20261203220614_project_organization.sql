-- Project organization: a short stable key per project (ALI-1, HER-1), areas as a controlled
-- vocabulary, and a list view with accent-free search text.
-- Tests: supabase/tests/project_organization.sql.

create extension if not exists unaccent with schema extensions;

create table public.areas (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (name = btrim(name) and name <> ''),
  notes text,
  created_at timestamptz not null default now()
);

create unique index areas_owner_lower_name on public.areas (owner_id, lower(name));

do $$
declare
  t text;
begin
  foreach t in array array['areas'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on table public.%I to authenticated', t);
    execute format('create index on public.%I (owner_id)', t);
    execute format(
      'create policy "Owners read their rows" on public.%I for select to authenticated
         using ((select auth.uid()) = owner_id)', t);
    execute format(
      'create policy "Owners insert their rows" on public.%I for insert to authenticated
         with check ((select auth.uid()) = owner_id)', t);
    execute format(
      'create policy "Owners update their rows" on public.%I for update to authenticated
         using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id)', t);
    execute format(
      'create policy "Owners delete their rows" on public.%I for delete to authenticated
         using ((select auth.uid()) = owner_id)', t);
  end loop;
end
$$;

-- The only place with the key prefixes. A new module without prefix fails here, not silently.
create function public.project_key_prefix(module text)
returns text
language plpgsql
immutable
security invoker
set search_path = ''
as $$
begin
  case module
    when 'food' then return 'ALI';
    when 'tools' then return 'HER';
    else
      raise exception 'el tipo de proyecto % no tiene prefijo de clave', module
        using errcode = 'check_violation';
  end case;
end;
$$;

grant execute on function public.project_key_prefix(text) to authenticated;

alter table public.research_projects
  add column area_id uuid references public.areas (id),
  add column key_number integer,
  add column key text;

create index on public.research_projects (area_id);

-- Existing projects: numbered per owner and module by creation order.
update public.research_projects p
set key_number = n.rn,
    key = public.project_key_prefix(p.module) || '-' || n.rn
from (
  select id, row_number() over (partition by owner_id, module order by created_at, id) as rn
  from public.research_projects
) n
where n.id = p.id;

alter table public.research_projects
  alter column key_number set not null,
  alter column key set not null,
  add unique (owner_id, module, key_number),
  add unique (owner_id, key);

-- The key is assigned here: whatever the client sends is ignored.
create function public.assign_project_key()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  select coalesce(max(key_number), 0) + 1 into new.key_number
  from public.research_projects
  where owner_id = new.owner_id and module = new.module;
  new.key := public.project_key_prefix(new.module) || '-' || new.key_number;
  return new;
end;
$$;

create function public.keep_project_identity()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.module <> old.module or new.key_number <> old.key_number or new.key <> old.key then
    raise exception 'un proyecto no cambia de tipo ni de clave'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

revoke execute on function public.assign_project_key() from public, anon, authenticated, service_role;
revoke execute on function public.keep_project_identity() from public, anon, authenticated, service_role;

create trigger assign_project_key
before insert on public.research_projects
for each row execute function public.assign_project_key();

create trigger keep_project_identity
before update of module, key_number, key on public.research_projects
for each row execute function public.keep_project_identity();

create view public.v_project_list with (security_invoker = true) as
select
  p.id,
  p.key,
  p.key_number,
  p.title,
  p.status,
  p.module,
  p.objective,
  p.scope,
  p.area_id,
  a.name as area_name,
  p.created_at,
  lower(extensions.unaccent(concat_ws(' ', p.key, p.title, p.objective, p.scope, a.name))) as search_text
from public.research_projects p
left join public.areas a on a.id = p.area_id;

revoke all on public.v_project_list from anon, authenticated;
grant select on public.v_project_list to authenticated;
