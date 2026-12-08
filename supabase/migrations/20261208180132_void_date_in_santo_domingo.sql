-- The void day was the session's current_date (UTC): between 20:00 and 24:00 in the Dominican
-- Republic it was already tomorrow. Same function, with the day of Santo Domingo.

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

  -- A nested update that only changes supplier_id or source_id is an FK action (set null when a
  -- supplier or source is deleted): it is not a void, and it must not be blocked.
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
