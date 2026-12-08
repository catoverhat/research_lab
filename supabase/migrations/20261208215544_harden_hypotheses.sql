-- Hardening of the two hypothesis migrations (migration-reviewer, 2026-12-08).
-- 1. An experiment could point at another user's hypothesis: an FK check ignores RLS and the insert
--    policy only looks at experiments.owner_id. With NO ACTION that experiment would block deleting
--    the hypothesis and even the other user's account. Same fix as the knowledge module: a composite
--    FK with the owner (MATCH SIMPLE: a null hypothesis_id is not checked).
-- 2. The creation date seals the preregistration and the project does not move: authenticated only
--    updates the three columns the app edits.

alter table public.hypotheses add unique (id, owner_id);

alter table public.experiments
  drop constraint experiments_hypothesis_id_fkey,
  add constraint experiments_hypothesis_id_fkey foreign key (hypothesis_id, owner_id) references public.hypotheses (id, owner_id);

revoke update on public.hypotheses from authenticated;
grant update (statement, rationale, status) on public.hypotheses to authenticated;
