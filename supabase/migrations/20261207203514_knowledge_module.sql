-- Module "Conocimiento": research to decide from theory, evidence and experience. A project (CON-n)
-- groups the questions of a topic; a question has statements (what is known), options, the agent's
-- recommendation and the owner's decision, its application and its outcome.
-- Tests: supabase/tests/knowledge_module.sql.

alter table public.research_projects drop constraint research_projects_module_check;
alter table public.research_projects
  add constraint research_projects_module_check check (module in ('food', 'tools', 'knowledge'));

-- Target of the composite FK that ties a question to knowledge projects of the same owner
-- (an FK check ignores RLS, so without the owner a user could hang rows from another's project).
alter table public.research_projects add unique (id, owner_id, module);

create or replace function public.project_key_prefix(module text)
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
    when 'knowledge' then return 'CON';
    else
      raise exception 'el tipo de proyecto % no tiene prefijo de clave', module
        using errcode = 'check_violation';
  end case;
end;
$$;

-- No cascade from the project: history is not deleted by accident. The statements and options
-- go with their question. An option that is chosen or recommended is not deleted (no action).
create table public.knowledge_questions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null,
  -- Always 'knowledge': with the composite FK, the question only fits in knowledge projects.
  project_module text not null generated always as ('knowledge') stored,
  position integer not null constraint knowledge_questions_position_positive check (position > 0),
  question text not null,
  context text,
  recommendation text,
  recommended_option_id uuid,
  decision text,
  decided_on date,
  chosen_option_id uuid,
  applied_in text,
  applied_on date,
  outcome text constraint knowledge_questions_outcome_values check (outcome in ('worked', 'partial', 'failed')),
  outcome_notes text,
  checked_on date,
  review_on date,
  notes text,
  created_at timestamptz not null default now(),
  unique (project_id, position),
  unique (id, owner_id),
  foreign key (project_id, owner_id, project_module) references public.research_projects (id, owner_id, module),
  constraint knowledge_questions_decision_pair check ((decision is null) = (decided_on is null)),
  constraint knowledge_questions_application_pair check ((applied_in is null) = (applied_on is null)),
  constraint knowledge_questions_outcome_pair check ((outcome is null) = (checked_on is null)),
  constraint knowledge_questions_option_needs_decision check (chosen_option_id is null or decision is not null),
  constraint knowledge_questions_application_needs_decision check (applied_in is null or decision is not null),
  constraint knowledge_questions_outcome_needs_application check (outcome is null or applied_in is not null),
  constraint knowledge_questions_applied_after_decided check (applied_on is null or applied_on >= decided_on),
  constraint knowledge_questions_checked_after_applied check (checked_on is null or checked_on >= applied_on)
);

create table public.knowledge_statements (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question_id uuid not null,
  position integer not null constraint knowledge_statements_position_positive check (position > 0),
  statement text not null,
  basis text not null constraint knowledge_statements_basis_values check (basis in ('observed', 'read', 'inferred', 'claimed')),
  source_title text,
  source_url text constraint knowledge_statements_source_url_http check (source_url ~ '^https?://'),
  -- As the source gives it ("julio de 2026", "sin fecha"); validity is watched with review_on.
  source_date text,
  evidence text,
  noted_on date,
  created_at timestamptz not null default now(),
  unique (question_id, position),
  foreign key (question_id, owner_id) references public.knowledge_questions (id, owner_id) on delete cascade,
  constraint knowledge_statements_read_needs_source check (basis <> 'read' or source_title is not null),
  constraint knowledge_statements_observed_needs_evidence check (basis <> 'observed' or evidence is not null)
);

create table public.knowledge_options (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question_id uuid not null,
  position integer not null constraint knowledge_options_position_positive check (position > 0),
  label text not null,
  how text,
  pros text,
  cons text,
  created_at timestamptz not null default now(),
  unique (question_id, position),
  unique (id, question_id, owner_id),
  foreign key (question_id, owner_id) references public.knowledge_questions (id, owner_id) on delete cascade
);

-- Chosen and recommended options belong to the same question and owner (composite FK, null skips it).
alter table public.knowledge_questions
  add foreign key (chosen_option_id, id, owner_id) references public.knowledge_options (id, question_id, owner_id),
  add foreign key (recommended_option_id, id, owner_id) references public.knowledge_options (id, question_id, owner_id);

create index on public.knowledge_questions (project_id, owner_id, project_module);
create index on public.knowledge_questions (chosen_option_id);
create index on public.knowledge_questions (recommended_option_id);
create index on public.knowledge_statements (question_id, owner_id);
create index on public.knowledge_options (question_id, owner_id);

do $$
declare
  t text;
begin
  foreach t in array array['knowledge_questions', 'knowledge_statements', 'knowledge_options'] loop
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
  q.review_on,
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
