-- Review of 20261208210119 (already applied, not edited): four hardenings.
-- Tests: supabase/tests/empty_projects_and_supplier_merge.sql.

-- 1. assign_project_key is security definer and runs before RLS's WITH CHECK: it must not trust an
-- owner_id sent by the client, or it would write (and lock) another owner's counter, and the error
-- would tell a user that exists (42501) from one that does not (23503). With auth.uid() null
-- (postgres, imports, tests) there is no caller to check.
-- A failed statement rolls its counter back, but an insert that ends without a row (on conflict do
-- nothing) has already used its number: the keys may have gaps, and never repeat.
create or replace function public.assign_project_key()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and new.owner_id is distinct from (select auth.uid()) then
    raise exception 'a project belongs to whoever creates it'
      using errcode = 'insufficient_privilege';
  end if;
  insert into public.project_key_counters as c (owner_id, module, last_number)
  values (new.owner_id, new.module, 1)
  on conflict (owner_id, module) do update set last_number = c.last_number + 1
  returning c.last_number into new.key_number;
  new.key := public.project_key_prefix(new.module) || '-' || new.key_number;
  return new;
end;
$$;

-- 2. The supplier's "on delete set null" no longer exists: a nested update (an FK action) can only
-- change source_id now. supplier_id only moves in merge_suppliers, with its flag.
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

  -- A nested update that only changes source_id is an FK action (set null when a source is
  -- deleted): it is not a void, and it must not be blocked.
  if pg_trigger_depth() > 1
     and (to_jsonb(new) - 'source_id') = (to_jsonb(old) - 'source_id') then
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

-- 3. Supabase's default privileges also give execute to service_role.
revoke execute on function public.merge_suppliers(uuid, uuid) from public, anon, service_role;
grant execute on function public.merge_suppliers(uuid, uuid) to authenticated;
