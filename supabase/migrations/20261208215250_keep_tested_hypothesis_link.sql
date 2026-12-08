-- Closes a loophole in 20261208214836: a recorded experiment could unlink its hypothesis, the
-- hypothesis could then be edited, and the experiment linked again. A recorded (completed or failed)
-- experiment now keeps the hypothesis it tested: it may gain one it lacked, never change or lose it.
-- Planned and cancelled experiments change it freely.
-- create or replace keeps the function's grants (execute revoked from every API role).

create or replace function public.keep_recorded_experiments_recorded()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if old.status in ('completed', 'failed')
     and (new.status not in ('completed', 'failed') or new.formulation_id <> old.formulation_id) then
    raise exception 'a recorded experiment cannot go back to planned or cancelled, nor change recipe; delete it instead'
      using errcode = 'check_violation';
  end if;

  if old.status in ('completed', 'failed')
     and old.hypothesis_id is not null
     and new.hypothesis_id is distinct from old.hypothesis_id then
    raise exception 'experiment already recorded: the hypothesis it tested cannot change'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger keep_recorded_experiments_recorded on public.experiments;
create trigger keep_recorded_experiments_recorded
before update of status, formulation_id, hypothesis_id on public.experiments
for each row execute function public.keep_recorded_experiments_recorded();
