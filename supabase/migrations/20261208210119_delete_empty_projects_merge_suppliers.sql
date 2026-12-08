-- Decided 2026-12-08 (CON-1 question 5): only an empty project is deleted and its key never comes
-- back; a supplier with prices is not deleted but merged into the right one.
-- Tests: supabase/tests/empty_projects_and_supplier_merge.sql.

-- 1. Only an empty project is deleted. Same as decision 34: NO ACTION (no clause), so deleting a
-- user (every owner_id cascades) still deletes everything in one statement.
alter table public.formulations
  drop constraint formulations_project_id_fkey,
  add constraint formulations_project_id_fkey foreign key (project_id) references public.research_projects (id);
alter table public.hypotheses
  drop constraint hypotheses_project_id_fkey,
  add constraint hypotheses_project_id_fkey foreign key (project_id) references public.research_projects (id);
alter table public.findings
  drop constraint findings_project_id_fkey,
  add constraint findings_project_id_fkey foreign key (project_id) references public.research_projects (id);
alter table public.research_reports
  drop constraint research_reports_project_id_fkey,
  add constraint research_reports_project_id_fkey foreign key (project_id) references public.research_projects (id);
alter table public.sources
  drop constraint sources_project_id_fkey,
  add constraint sources_project_id_fkey foreign key (project_id) references public.research_projects (id);
alter table public.attachments
  drop constraint attachments_project_id_fkey,
  add constraint attachments_project_id_fkey foreign key (project_id) references public.research_projects (id);

-- 2. A key never comes back: the last number given per owner and module, which only goes up.
-- The API must not touch it (lowering it would reuse a key): RLS on without policies and no grants
-- to any API role. Only assign_project_key, security definer, writes it. The table has no
-- insert/update/delete policies and no owner_id index of its own because the API never uses it
-- (the primary key already leads with owner_id).
create table public.project_key_counters (
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  module text not null,
  last_number integer not null check (last_number > 0),
  primary key (owner_id, module)
);

alter table public.project_key_counters enable row level security;
revoke all on table public.project_key_counters from anon, authenticated, service_role;

-- Existing owners start at their current highest number.
insert into public.project_key_counters (owner_id, module, last_number)
select owner_id, module, max(key_number)
from public.research_projects
group by owner_id, module;

-- Security definer so it can write the counter, which the caller cannot: qualified names, empty
-- search_path, and it only uses new.owner_id, which the insert policy ties to the caller. The row lock
-- of the upsert serializes concurrent inserts; if the project insert fails, the counter rolls back too.
create or replace function public.assign_project_key()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.project_key_counters as c (owner_id, module, last_number)
  values (new.owner_id, new.module, 1)
  on conflict (owner_id, module) do update set last_number = c.last_number + 1
  returning c.last_number into new.key_number;
  new.key := public.project_key_prefix(new.module) || '-' || new.key_number;
  return new;
end;
$$;

-- 3. A supplier with prices is not deleted (it is merged): same NO ACTION as above.
alter table public.product_prices
  drop constraint product_prices_supplier_id_fkey,
  add constraint product_prices_supplier_id_fkey foreign key (supplier_id) references public.suppliers (id);

-- 4. The only exception to "a price never changes": merging a badly typed supplier into the right
-- one. The observation is the same; only its name was repeated.
-- The flag below is not the lock: anyone can set it, but moving a price needs UPDATE on supplier_id and
-- authenticated only has UPDATE (void_reason), so a client's update fails with 42501 before this trigger
-- runs. Only merge_suppliers (security definer, runs as the table owner) gets this far, and even then
-- the flag lets through just a change of supplier_id.
create or replace function public.guard_price_void()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- INSERT is table-wide for authenticated: a price cannot be born voided (or with a chosen date).
  if tg_op = 'INSERT' then
    if new.void_reason is not null or new.voided_on is not null then
      raise exception 'a new price cannot be voided; void it after it exists'
        using errcode = 'check_violation';
    end if;
    return new;
  end if;

  -- merge_suppliers moves the prices (valid or voided) of one supplier to another, and nothing else.
  if current_setting('research_lab.merging_suppliers', true) = 'on'
     and (to_jsonb(new) - 'supplier_id') = (to_jsonb(old) - 'supplier_id') then
    return new;
  end if;

  -- A nested update that only changes supplier_id or source_id is an FK action (set null when a
  -- source is deleted): it is not a void, and it must not be blocked.
  if pg_trigger_depth() > 1
     and (to_jsonb(new) - 'supplier_id' - 'source_id') = (to_jsonb(old) - 'supplier_id' - 'source_id') then
    return new;
  end if;

  if old.void_reason is not null then
    raise exception 'a voided price is final; add a new price instead'
      using errcode = 'check_violation';
  end if;

  if new.void_reason is null then
    raise exception 'only voiding is allowed on a price; add a new price to correct it'
      using errcode = 'check_violation';
  end if;

  -- The app's day is Santo Domingo's (today() in src/shared/format.ts), not the session's (UTC in Supabase).
  new.voided_on := (now() at time zone 'America/Santo_Domingo')::date;
  return new;
end;
$$;

-- Moves every price of p_from (valid and voided) to p_into and deletes p_from, in one transaction.
-- Security definer because the caller cannot update supplier_id: it checks the owner by hand
-- (definer skips RLS) and a supplier that is not the caller's is the same as one that does not exist.
create function public.merge_suppliers(p_from uuid, p_into uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  found_count integer;
  moved integer;
begin
  if p_from = p_into then
    raise exception 'a supplier cannot be merged into itself'
      using errcode = 'check_violation';
  end if;

  -- Locked in id order so two merges at once cannot deadlock.
  select count(*) into found_count
  from (
    select id from public.suppliers
    where id in (p_from, p_into) and owner_id = (select auth.uid())
    order by id
    for update
  ) s;
  if found_count <> 2 then
    raise exception 'supplier not found' using errcode = 'no_data_found';
  end if;

  perform set_config('research_lab.merging_suppliers', 'on', true);
  update public.product_prices
  set supplier_id = p_into
  where supplier_id = p_from and owner_id = (select auth.uid());
  get diagnostics moved = row_count;
  perform set_config('research_lab.merging_suppliers', 'off', true);

  delete from public.suppliers where id = p_from;
  return moved;
end;
$$;

revoke execute on function public.merge_suppliers(uuid, uuid) from public, anon;
grant execute on function public.merge_suppliers(uuid, uuid) to authenticated;
