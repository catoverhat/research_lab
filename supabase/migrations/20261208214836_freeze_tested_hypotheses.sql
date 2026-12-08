-- Decided 2026-12-08 (CON-1 question 6). A hypothesis is worth something if it was written before
-- the result and is not rewritten afterwards (preregistration). Like a tested recipe (decision 6):
-- once a recorded (completed or failed) experiment tests it, its statement and rationale are frozen;
-- its status (the verdict) always changes.

create function public.freeze_tested_hypotheses()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if exists (
    select 1
    from public.experiments e
    where e.hypothesis_id = old.id
      and e.status in ('completed', 'failed')
  ) then
    raise exception 'hypothesis already tested by a recorded experiment: its statement and rationale cannot change'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

revoke execute on function public.freeze_tested_hypotheses() from public, anon, authenticated, service_role;

-- "when" makes a verdict-only update (or one that saves the same text) skip the lookup.
create trigger freeze_tested_hypotheses
before update of statement, rationale on public.hypotheses
for each row
when (old.statement is distinct from new.statement or old.rationale is distinct from new.rationale)
execute function public.freeze_tested_hypotheses();

-- An experiment blocks deleting its hypothesis (no set null): without it the experiment would
-- lose what it tested. Deleting a user still deletes everything: NO ACTION is checked at the end
-- of the statement, after the cascade has removed the experiments too.
alter table public.experiments
  drop constraint experiments_hypothesis_id_fkey,
  add constraint experiments_hypothesis_id_fkey foreign key (hypothesis_id) references public.hypotheses (id);
