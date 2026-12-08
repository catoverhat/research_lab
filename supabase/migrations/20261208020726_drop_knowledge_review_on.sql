-- Remove the review date of knowledge questions (decided by the user on 2026-12-07): checked_on already says when the result was checked.
-- The view selects the column, so it is dropped and recreated without it.
drop view public.v_knowledge_questions;

alter table public.knowledge_questions drop column review_on;

-- The status is not stored: it is computed from what is recorded.
create view public.v_knowledge_questions with (security_invoker = true) as
select
  q.id as question_id,
  q.project_id,
  p.key as project_key,
  q.position,
  q.question,
  case
    when q.outcome is not null then 'checked'
    when q.applied_in is not null then 'applied'
    when q.decision is not null then 'decided'
    else 'open'
  end as status,
  q.recommendation,
  q.recommended_option_id,
  q.decision,
  q.decided_on,
  q.chosen_option_id,
  q.applied_on,
  q.outcome,
  q.checked_on,
  (select count(*) from public.knowledge_statements s where s.question_id = q.id) as statements,
  (select count(*) from public.knowledge_statements s where s.question_id = q.id and s.basis = 'observed') as observed_statements,
  (select count(*) from public.knowledge_statements s where s.question_id = q.id and s.basis = 'read') as read_statements,
  (select count(*) from public.knowledge_statements s where s.question_id = q.id and s.basis = 'inferred') as inferred_statements,
  (select count(*) from public.knowledge_statements s where s.question_id = q.id and s.basis = 'claimed') as claimed_statements,
  (select count(*) from public.knowledge_options o where o.question_id = q.id) as options
from public.knowledge_questions q
join public.research_projects p on p.id = q.project_id;

revoke all on table public.v_knowledge_questions from anon, authenticated;
grant select on table public.v_knowledge_questions to authenticated;
