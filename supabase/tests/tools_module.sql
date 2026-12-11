-- Module "Herramientas": tools, workspaces, evaluations, checks and adoptions.
-- Completed evaluations are history, the rules live in checks/triggers, owners only see their rows.
begin;

select plan(51);

insert into auth.users (id, raw_app_meta_data, raw_user_meta_data) values
  ('10000000-0000-0000-0000-0000000000e1', '{}', '{}'),
  ('10000000-0000-0000-0000-0000000000e2', '{}', '{}');

-- E1 owns everything
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true);

insert into public.research_projects (id, title) values ('20000000-0000-0000-0000-0000000000e1', 'Tools');
insert into public.research_projects (id, title, module) values ('20000000-0000-0000-0000-0000000000e2', 'Tools 2', 'tools');
insert into public.workspaces (id, name, repo_url) values
  ('60000000-0000-0000-0000-0000000000e1', 'repo-a', 'https://github.com/x/a'),
  ('60000000-0000-0000-0000-0000000000e2', 'repo-b', null);
insert into public.tools (id, name, kind) values
  ('30000000-0000-0000-0000-0000000000e1', 'owner/tool1', 'library'),
  ('30000000-0000-0000-0000-0000000000e2', 'owner/tool2', 'cli'),
  ('30000000-0000-0000-0000-0000000000e3', 'owner/tool3', 'skill');
insert into public.tool_evaluations (id, project_id, tool_id, question, status, revision, evaluated_on, recommendation) values
  ('70000000-0000-0000-0000-0000000000e1', '20000000-0000-0000-0000-0000000000e2',
   '30000000-0000-0000-0000-0000000000e1', 'Vale la pena?', 'completed', 'abc123', '2026-12-01', 'adopt'),
  ('70000000-0000-0000-0000-0000000000e2', '20000000-0000-0000-0000-0000000000e2',
   '30000000-0000-0000-0000-0000000000e1', 'Para el resumen', 'planned', null, null, null),
  ('70000000-0000-0000-0000-0000000000e3', '20000000-0000-0000-0000-0000000000e2',
   '30000000-0000-0000-0000-0000000000e1', 'Sin comprobaciones', 'planned', null, null, null),
  ('70000000-0000-0000-0000-0000000000e4', '20000000-0000-0000-0000-0000000000e2',
   '30000000-0000-0000-0000-0000000000e2', 'Para borrar', 'completed', 'v1', '2026-12-01', 'reject'),
  ('70000000-0000-0000-0000-0000000000e6', '20000000-0000-0000-0000-0000000000e2',
   '30000000-0000-0000-0000-0000000000e2', 'Para adoptar', 'planned', null, null, null);
insert into public.tool_checks (id, evaluation_id, criterion, result, statement, basis) values
  ('80000000-0000-0000-0000-0000000000e1', '70000000-0000-0000-0000-0000000000e2', 'license', 'favorable', 'MIT', 'claimed'),
  ('80000000-0000-0000-0000-0000000000e2', '70000000-0000-0000-0000-0000000000e2', 'license', 'unfavorable', 'Doble licencia', 'claimed'),
  ('80000000-0000-0000-0000-0000000000e3', '70000000-0000-0000-0000-0000000000e2', 'maintenance', null, 'Sin mirar', 'inferred');
insert into public.tool_adoptions (id, tool_id, workspace_id, evaluation_id) values
  ('90000000-0000-0000-0000-0000000000e1', '30000000-0000-0000-0000-0000000000e1', null, '70000000-0000-0000-0000-0000000000e1');

-- 1-2: project module
select is((select module from public.research_projects where id = '20000000-0000-0000-0000-0000000000e1'),
  'food', 'a project is a food project by default');
select throws_ok(
  $$ insert into public.research_projects (title, module) values ('x', 'other') $$,
  '23514', null, 'an unknown module is rejected'
);

-- 3-8: RLS
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000e2","role":"authenticated"}', true);
select is(
  (select count(*) from (
     select id from public.workspaces union all select id from public.tools
     union all select id from public.tool_evaluations union all select id from public.tool_checks
     union all select id from public.tool_adoptions) t),
  0::bigint, 'another user sees none of the rows in the new tables'
);
select is(
  (select count(*) from (
     select evaluation_id from public.v_tool_evaluation_summary union all
     select adoption_id from public.v_tool_inventory) t),
  0::bigint, 'another user sees none of the rows in the new views'
);
insert into public.research_projects (id, title, module) values ('20000000-0000-0000-0000-0000000000e3', 'Tools E2', 'tools');
select is(
  (select array[context -> 'tool_evaluations', context -> 'tool_inventory']
   from public.v_research_context where project_id = '20000000-0000-0000-0000-0000000000e3'),
  array['[]'::jsonb, '[]'::jsonb],
  'another tools project does not get the evaluations or the inventory of the owner'
);
select throws_ok(
  $$ insert into public.tools (owner_id, name, kind) values ('10000000-0000-0000-0000-0000000000e1', 'x/y', 'cli') $$,
  '42501', null, 'a user cannot insert a tool for another owner'
);
do $$
declare n bigint; m bigint;
begin
  update public.tool_evaluations set notes = 'hackeado' where id = '70000000-0000-0000-0000-0000000000e2';
  get diagnostics n = row_count;
  update public.tools set name = 'hackeado' where id = '30000000-0000-0000-0000-0000000000e1';
  get diagnostics m = row_count;
  perform set_config('test.upd', (n + m)::text, true);
  delete from public.tool_evaluations where id = '70000000-0000-0000-0000-0000000000e2';
  get diagnostics n = row_count;
  delete from public.tools where id = '30000000-0000-0000-0000-0000000000e3';
  get diagnostics m = row_count;
  perform set_config('test.del', (n + m)::text, true);
end
$$;
select is(current_setting('test.upd'), '0', 'another user cannot update the rows of the owner');
select is(current_setting('test.del'), '0', 'another user cannot delete the rows of the owner');
reset role;
set local role anon;
select throws_ok($$ select * from public.tools $$, '42501', null, 'anon cannot read tools');
select throws_ok($$ select * from public.v_tool_inventory $$, '42501', null, 'anon cannot read the inventory');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true);

select is(
  (select array[(select notes from public.tool_evaluations where id = '70000000-0000-0000-0000-0000000000e2')::text,
                (select name from public.tools where id = '30000000-0000-0000-0000-0000000000e1')]::text[]
   || (select array[count(*)::text] from public.tools where id = '30000000-0000-0000-0000-0000000000e3')),
  array[null, 'owner/tool1', '1']::text[], 'the owner rows are untouched after the attempts of another user'
);

-- 9-13: evaluation checks
select throws_ok(
  $$ insert into public.tool_evaluations (project_id, tool_id, question, status, evaluated_on, recommendation)
     values ('20000000-0000-0000-0000-0000000000e2', '30000000-0000-0000-0000-0000000000e1', 'q', 'completed', '2026-12-01', 'adopt') $$,
  '23514', null, 'a completed evaluation needs its revision'
);
select throws_ok(
  $$ insert into public.tool_evaluations (project_id, tool_id, question, recommendation)
     values ('20000000-0000-0000-0000-0000000000e2', '30000000-0000-0000-0000-0000000000e1', 'q', 'adopt') $$,
  '23514', null, 'a planned evaluation recommends nothing'
);
select throws_ok(
  $$ update public.tool_evaluations set decision = 'adopt' where id = '70000000-0000-0000-0000-0000000000e1' $$,
  '23514', null, 'a decision needs its date'
);
select throws_ok(
  $$ update public.tool_evaluations set decision = 'adopt', decided_on = '2026-12-02'
     where id = '70000000-0000-0000-0000-0000000000e2' $$,
  '23514', null, 'a planned evaluation has no decision'
);
select throws_ok(
  $$ update public.tool_evaluations set baseline_evaluation_id = id where id = '70000000-0000-0000-0000-0000000000e2' $$,
  '23514', null, 'an evaluation cannot be its own baseline'
);

-- 14-20: completed evaluations are history
select throws_ok(
  $$ update public.tool_evaluations set status = 'cancelled' where id = '70000000-0000-0000-0000-0000000000e1' $$,
  '23514', null, 'a completed evaluation cannot change status'
);
select throws_ok(
  $$ update public.tool_evaluations set revision = 'def456' where id = '70000000-0000-0000-0000-0000000000e1' $$,
  '23514', null, 'a completed evaluation keeps its revision'
);
select throws_ok(
  $$ update public.tool_evaluations set tool_id = '30000000-0000-0000-0000-0000000000e3'
     where id = '70000000-0000-0000-0000-0000000000e1' $$,
  '23514', null, 'a completed evaluation keeps its tool'
);
select throws_ok(
  $$ update public.tool_evaluations set workspace_id = '60000000-0000-0000-0000-0000000000e1'
     where id = '70000000-0000-0000-0000-0000000000e1' $$,
  '23514', null, 'a completed evaluation keeps its workspace'
);
select lives_ok(
  $$ update public.tool_evaluations set notes = 'nota' where id = '70000000-0000-0000-0000-0000000000e1' $$,
  'notes of a completed evaluation can be edited'
);
select lives_ok(
  $$ update public.tool_evaluations set decision = 'adopt_with_conditions', decided_on = '2026-12-02'
     where id = '70000000-0000-0000-0000-0000000000e1' $$,
  'the decision of a completed evaluation can be recorded'
);
select lives_ok(
  $$ delete from public.tool_evaluations where id = '70000000-0000-0000-0000-0000000000e4' $$,
  'a completed evaluation can be deleted'
);

-- 21-23: checks
select throws_ok(
  $$ insert into public.tool_checks (evaluation_id, criterion, statement, basis, related_tool_id)
     values ('70000000-0000-0000-0000-0000000000e2', 'security', 's', 'claimed', '30000000-0000-0000-0000-0000000000e3') $$,
  '23514', null, 'only an overlap check can point to another tool'
);
select throws_ok(
  $$ insert into public.tool_checks (evaluation_id, criterion, statement, basis)
     values ('70000000-0000-0000-0000-0000000000e2', 'security', 's', 'read') $$,
  '23514', null, 'a read check needs evidence'
);
select throws_ok(
  $$ insert into public.tool_checks (evaluation_id, criterion, statement, basis)
     values ('70000000-0000-0000-0000-0000000000e2', 'nope', 's', 'claimed') $$,
  '22P02', null, 'an unknown criterion is rejected'
);

-- 24-26: adoptions
select throws_ok(
  $$ insert into public.tool_adoptions (tool_id, workspace_id, evaluation_id)
     values ('30000000-0000-0000-0000-0000000000e1', null, '70000000-0000-0000-0000-0000000000e1') $$,
  '23505', null, 'a tool has one active global adoption'
);
select lives_ok(
  $$ update public.tool_adoptions set adopted_on = '2026-01-01', removed_on = '2026-06-01'
       where id = '90000000-0000-0000-0000-0000000000e1';
     insert into public.tool_adoptions (tool_id, workspace_id, evaluation_id)
       values ('30000000-0000-0000-0000-0000000000e1', null, '70000000-0000-0000-0000-0000000000e1') $$,
  'once removed, the tool can be adopted again'
);
select lives_ok(
  $$ insert into public.tool_adoptions (tool_id, workspace_id, evaluation_id) values
       ('30000000-0000-0000-0000-0000000000e2', '60000000-0000-0000-0000-0000000000e1', '70000000-0000-0000-0000-0000000000e6'),
       ('30000000-0000-0000-0000-0000000000e2', '60000000-0000-0000-0000-0000000000e2', '70000000-0000-0000-0000-0000000000e6') $$,
  'a tool can be active in two repositories'
);

-- Catalog rules: an adoption comes from an evaluation of its own tool
select throws_ok(
  $$ insert into public.tool_adoptions (tool_id, workspace_id)
     values ('30000000-0000-0000-0000-0000000000e3', '60000000-0000-0000-0000-0000000000e1') $$,
  '23502', null, 'an adoption needs its evaluation'
);
select throws_ok(
  $$ insert into public.tool_adoptions (tool_id, workspace_id, evaluation_id)
     values ('30000000-0000-0000-0000-0000000000e3', '60000000-0000-0000-0000-0000000000e1', '70000000-0000-0000-0000-0000000000e1') $$,
  '23514', null, 'an adoption cannot come from the evaluation of another tool'
);
select throws_ok(
  $$ update public.tool_adoptions set evaluation_id = '70000000-0000-0000-0000-0000000000e6'
     where id = '90000000-0000-0000-0000-0000000000e1' $$,
  '23514', null, 'an adoption cannot move to the evaluation of another tool'
);
select throws_ok(
  $$ delete from public.tool_evaluations where id = '70000000-0000-0000-0000-0000000000e1' $$,
  '23503', null, 'an evaluation with adoptions cannot be deleted'
);

-- 27-28: history is not deleted by cascade
select throws_ok(
  $$ delete from public.tools where id = '30000000-0000-0000-0000-0000000000e1' $$,
  '23503', null, 'a tool with evaluations cannot be deleted'
);
select throws_ok(
  $$ delete from public.research_projects where id = '20000000-0000-0000-0000-0000000000e2' $$,
  '23503', null, 'a project with evaluations cannot be deleted'
);

-- 29-32: views
select is(
  (select array[checks, favorable, unfavorable, undetermined, criteria_without_check]::int[]
   from public.v_tool_evaluation_summary where evaluation_id = '70000000-0000-0000-0000-0000000000e2'),
  array[3, 1, 1, 1, 6], 'the summary counts checks by result and criteria without checks'
);
select is(
  (select array[checks, criteria_without_check]::int[]
   from public.v_tool_evaluation_summary where evaluation_id = '70000000-0000-0000-0000-0000000000e3'),
  array[0, 8], 'an evaluation without checks has all criteria uncovered'
);
select is(
  (select count(*) from public.v_tool_inventory
   where tool_id = '30000000-0000-0000-0000-0000000000e1'),
  1::bigint, 'the inventory shows only the active adoption'
);
select is(
  (select jsonb_array_length(context -> 'tool_evaluations') from public.v_research_context
   where project_id = '20000000-0000-0000-0000-0000000000e2'),
  4, 'the research context carries the evaluations of a tools project'
);

-- findings of a tools project hang from an evaluation, which then cannot be deleted
insert into public.tool_evaluations (id, project_id, tool_id, question)
values ('70000000-0000-0000-0000-0000000000e5', '20000000-0000-0000-0000-0000000000e2',
        '30000000-0000-0000-0000-0000000000e3', 'Para el hallazgo');
select lives_ok(
  $$ insert into public.findings (id, project_id, statement, evidence_level, tool_evaluation_id)
     values ('a0000000-0000-0000-0000-0000000000e1', '20000000-0000-0000-0000-0000000000e2', 'h', 'preliminary',
             '70000000-0000-0000-0000-0000000000e5') $$,
  'a finding can point to a tool evaluation'
);
select throws_ok(
  $$ insert into public.findings (project_id, statement, evidence_level)
     values ('20000000-0000-0000-0000-0000000000e2', 'suelto', 'preliminary') $$,
  '23514', null, 'a finding of a tools project needs its evaluation'
);
select throws_ok(
  $$ update public.findings set tool_evaluation_id = null where id = 'a0000000-0000-0000-0000-0000000000e1' $$,
  '23514', null, 'a finding of a tools project cannot lose its evaluation'
);
select lives_ok(
  $$ insert into public.findings (project_id, statement, evidence_level)
     values ('20000000-0000-0000-0000-0000000000e1', 'sin herramienta', 'preliminary') $$,
  'a finding of a food project needs no evaluation'
);
select throws_ok(
  $$ update public.findings set project_id = '20000000-0000-0000-0000-0000000000e2'
     where statement = 'sin herramienta' $$,
  '23514', null, 'a finding without evaluation cannot move into a tools project'
);
select throws_ok(
  $$ delete from public.tool_evaluations where id = '70000000-0000-0000-0000-0000000000e5' $$,
  '23503', null, 'an evaluation with findings cannot be deleted'
);

-- hypotheses do not exist in a tools project
select throws_ok(
  $$ insert into public.hypotheses (project_id, statement) values ('20000000-0000-0000-0000-0000000000e2', 'h') $$,
  '23514', null, 'a tools project has no hypotheses'
);
select lives_ok(
  $$ insert into public.hypotheses (project_id, statement) values ('20000000-0000-0000-0000-0000000000e1', 'h') $$,
  'a food project has hypotheses'
);
select throws_ok(
  $$ update public.hypotheses set project_id = '20000000-0000-0000-0000-0000000000e2'
     where project_id = '20000000-0000-0000-0000-0000000000e1' $$,
  '42501', null, 'a hypothesis cannot move to another project: project_id is not updatable (column grants)'
);

-- latest version and the day it was checked go together
select throws_ok(
  $$ update public.tools set latest_version = '2.0.0' where id = '30000000-0000-0000-0000-0000000000e1' $$,
  '23514', null, 'the latest version needs the day it was checked'
);
select lives_ok(
  $$ update public.tools set latest_version = '2.0.0', latest_checked_on = '2026-12-10'
     where id = '30000000-0000-0000-0000-0000000000e1' $$,
  'the latest version is saved with its check date'
);

-- 33: deleting the user deletes everything
reset role;
delete from auth.users where id = '10000000-0000-0000-0000-0000000000e1';
select is(
  (select count(*) from (
     select id from public.workspaces where owner_id = '10000000-0000-0000-0000-0000000000e1' union all select id from public.tools where owner_id = '10000000-0000-0000-0000-0000000000e1'
     union all select id from public.tool_evaluations where owner_id = '10000000-0000-0000-0000-0000000000e1' union all select id from public.tool_checks where owner_id = '10000000-0000-0000-0000-0000000000e1'
     union all select id from public.tool_adoptions where owner_id = '10000000-0000-0000-0000-0000000000e1') t),
  0::bigint, 'deleting the user deletes their rows in the new tables'
);

select * from finish();
rollback;
