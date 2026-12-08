-- Module "Conocimiento": questions, statements and options.
-- The order (decision, application, outcome) lives in checks, owners only see their rows.
begin;

select plan(51);

insert into auth.users (id, raw_app_meta_data, raw_user_meta_data) values
  ('10000000-0000-0000-0000-0000000000f1', '{}', '{}'),
  ('10000000-0000-0000-0000-0000000000f2', '{}', '{}');

-- F1 owns everything
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000f1","role":"authenticated"}', true);

insert into public.research_projects (id, title, module) values
  ('20000000-0000-0000-0000-0000000000f1', 'Conocimiento', 'knowledge'),
  ('20000000-0000-0000-0000-0000000000f2', 'Alimentos', 'food');

-- four questions, all open at first; options come next and then the updates (the chosen option must exist)
insert into public.knowledge_questions (id, project_id, position, question) values
  ('b0000000-0000-0000-0000-0000000000f1', '20000000-0000-0000-0000-0000000000f1', 1, 'Abierta'),
  ('b0000000-0000-0000-0000-0000000000f2', '20000000-0000-0000-0000-0000000000f1', 2, 'Decidida'),
  ('b0000000-0000-0000-0000-0000000000f3', '20000000-0000-0000-0000-0000000000f1', 3, 'Aplicada'),
  ('b0000000-0000-0000-0000-0000000000f4', '20000000-0000-0000-0000-0000000000f1', 4, 'Comprobada');
insert into public.knowledge_options (id, question_id, position, label) values
  ('c0000000-0000-0000-0000-0000000000f1', 'b0000000-0000-0000-0000-0000000000f1', 1, 'A1'),
  ('c0000000-0000-0000-0000-0000000000f2', 'b0000000-0000-0000-0000-0000000000f1', 2, 'A2'),
  ('c0000000-0000-0000-0000-0000000000f3', 'b0000000-0000-0000-0000-0000000000f2', 1, 'B1'),
  ('c0000000-0000-0000-0000-0000000000f4', 'b0000000-0000-0000-0000-0000000000f3', 1, 'C1'),
  ('c0000000-0000-0000-0000-0000000000f5', 'b0000000-0000-0000-0000-0000000000f4', 1, 'D1');
insert into public.knowledge_statements (id, question_id, position, statement, basis, source_title, evidence) values
  ('d0000000-0000-0000-0000-0000000000f1', 'b0000000-0000-0000-0000-0000000000f1', 1, 's1', 'observed', null, 'pantalla X'),
  ('d0000000-0000-0000-0000-0000000000f2', 'b0000000-0000-0000-0000-0000000000f1', 2, 's2', 'read', 'Libro', null),
  ('d0000000-0000-0000-0000-0000000000f3', 'b0000000-0000-0000-0000-0000000000f1', 3, 's3', 'claimed', null, null);
update public.knowledge_questions
set decision = 'x', decided_on = '2026-12-01', chosen_option_id = 'c0000000-0000-0000-0000-0000000000f3'
where id = 'b0000000-0000-0000-0000-0000000000f2';
update public.knowledge_questions
set decision = 'x', decided_on = '2026-12-01', chosen_option_id = 'c0000000-0000-0000-0000-0000000000f4',
    applied_in = 'commit abc', applied_on = '2026-12-02'
where id = 'b0000000-0000-0000-0000-0000000000f3';
update public.knowledge_questions
set decision = 'x', decided_on = '2026-12-01', chosen_option_id = 'c0000000-0000-0000-0000-0000000000f5',
    applied_in = 'commit abc', applied_on = '2026-12-02', outcome = 'worked', checked_on = '2026-12-03'
where id = 'b0000000-0000-0000-0000-0000000000f4';

-- 1-2: project key
select is((select key from public.research_projects where id = '20000000-0000-0000-0000-0000000000f1'),
  'CON-1', 'the first knowledge project is CON-1');
select is(public.project_key_prefix('knowledge'), 'CON', 'knowledge projects have the CON prefix');

-- 3-5: RLS
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000f2","role":"authenticated"}', true);
select is(
  (select count(*) from (
     select id from public.knowledge_questions union all select id from public.knowledge_statements
     union all select id from public.knowledge_options union all select question_id from public.v_knowledge_questions) t),
  0::bigint, 'another user sees none of the rows in the new tables and view'
);
select throws_ok(
  $$ insert into public.knowledge_options (owner_id, question_id, position, label)
     values ('10000000-0000-0000-0000-0000000000f1', 'b0000000-0000-0000-0000-0000000000f1', 9, 'x') $$,
  '42501', null, 'a user cannot insert an option for another owner'
);
do $$
declare n bigint; m bigint;
begin
  update public.knowledge_questions set notes = 'hackeado' where id = 'b0000000-0000-0000-0000-0000000000f1';
  get diagnostics n = row_count;
  update public.knowledge_statements set statement = 'hackeado' where id = 'd0000000-0000-0000-0000-0000000000f1';
  get diagnostics m = row_count;
  perform set_config('test.upd', (n + m)::text, true);
  delete from public.knowledge_questions where id = 'b0000000-0000-0000-0000-0000000000f1';
  get diagnostics n = row_count;
  delete from public.knowledge_statements where id = 'd0000000-0000-0000-0000-0000000000f1';
  get diagnostics m = row_count;
  n := n + m;
  delete from public.knowledge_options where id = 'c0000000-0000-0000-0000-0000000000f2';
  get diagnostics m = row_count;
  perform set_config('test.del', (n + m)::text, true);
end
$$;
select is(current_setting('test.upd') || current_setting('test.del'), '00',
  'another user cannot update or delete the rows of the owner');
reset role;
set local role anon;
select throws_ok($$ select * from public.knowledge_questions $$, '42501', null, 'anon cannot read questions');
select throws_ok($$ select * from public.v_knowledge_questions $$, '42501', null, 'anon cannot read the view');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000f1","role":"authenticated"}', true);

-- 8-10: a question belongs to a knowledge project
select throws_ok(
  $$ insert into public.knowledge_questions (project_id, position, question)
     values ('20000000-0000-0000-0000-0000000000f2', 1, 'en alimentos') $$,
  '23503', null, 'a question cannot go in a food project'
);
-- Triggers off (superuser, replica role) so the module check itself answers, not assign_project_key.
reset role;
set local session_replication_role = replica;
select throws_ok(
  $$ insert into public.research_projects (owner_id, title, module, key_number, key)
     values ('10000000-0000-0000-0000-0000000000f1', 'x', 'other', 99, 'X-99') $$,
  '23514', 'new row for relation "research_projects" violates check constraint "research_projects_module_check"',
  'an unknown module is rejected by the module check'
);
set local session_replication_role = origin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000f1","role":"authenticated"}', true);
select throws_ok(
  $$ insert into public.knowledge_questions (owner_id, project_id, position, question)
     values ('10000000-0000-0000-0000-0000000000f2', '20000000-0000-0000-0000-0000000000f1', 9, 'x') $$,
  '42501', null, 'a user cannot insert a question for another owner'
);
select throws_ok(
  $$ insert into public.knowledge_statements (owner_id, question_id, position, statement, basis)
     values ('10000000-0000-0000-0000-0000000000f2', 'b0000000-0000-0000-0000-0000000000f1', 9, 's', 'claimed') $$,
  '42501', null, 'a user cannot insert a statement for another owner'
);
select throws_ok(
  $$ insert into public.knowledge_questions (project_id, position, question)
     values ('20000000-0000-0000-0000-0000000000f1', 1, 'repetida') $$,
  '23505', null, 'two questions of a project cannot share a position'
);

-- another owner's project, question and options are out of reach (an FK check ignores RLS)
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000f2","role":"authenticated"}', true);
select throws_ok(
  $$ insert into public.knowledge_questions (project_id, position, question)
     values ('20000000-0000-0000-0000-0000000000f1', 9, 'ajena') $$,
  '23503', null, 'a user cannot hang a question from the project of another'
);
select throws_ok(
  $$ insert into public.knowledge_statements (question_id, position, statement, basis)
     values ('b0000000-0000-0000-0000-0000000000f1', 9, 's', 'claimed') $$,
  '23503', null, 'a user cannot add a statement to the question of another'
);
select throws_ok(
  $$ insert into public.knowledge_options (question_id, position, label)
     values ('b0000000-0000-0000-0000-0000000000f1', 9, 'x') $$,
  '23503', null, 'a user cannot add an option to the question of another'
);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000f1","role":"authenticated"}', true);

-- 11-13: pairs
select throws_ok(
  $$ update public.knowledge_questions set decision = 'x' where id = 'b0000000-0000-0000-0000-0000000000f1' $$,
  '23514', null, 'a decision needs its date'
);
select throws_ok(
  $$ update public.knowledge_questions set decided_on = '2026-12-01' where id = 'b0000000-0000-0000-0000-0000000000f1' $$,
  '23514', null, 'a decision date needs its decision'
);
select throws_ok(
  $$ update public.knowledge_questions set applied_in = 'commit' where id = 'b0000000-0000-0000-0000-0000000000f2' $$,
  '23514', null, 'an application needs its date'
);
select throws_ok(
  $$ update public.knowledge_questions set applied_on = '2026-12-02' where id = 'b0000000-0000-0000-0000-0000000000f2' $$,
  '23514', null, 'an application date needs its application'
);
select throws_ok(
  $$ update public.knowledge_questions set outcome = 'worked' where id = 'b0000000-0000-0000-0000-0000000000f3' $$,
  '23514', null, 'an outcome needs its date'
);
select throws_ok(
  $$ update public.knowledge_questions set outcome = null where id = 'b0000000-0000-0000-0000-0000000000f4' $$,
  '23514', null, 'an outcome date needs its outcome'
);

-- 17-20: order
select throws_ok(
  $$ update public.knowledge_questions set applied_in = 'commit', applied_on = '2026-12-02'
     where id = 'b0000000-0000-0000-0000-0000000000f1' $$,
  '23514', null, 'without a decision there is no application'
);
select throws_ok(
  $$ update public.knowledge_questions set outcome = 'worked', checked_on = '2026-12-03'
     where id = 'b0000000-0000-0000-0000-0000000000f2' $$,
  '23514', null, 'without an application there is no outcome'
);
select throws_ok(
  $$ update public.knowledge_questions set chosen_option_id = 'c0000000-0000-0000-0000-0000000000f1'
     where id = 'b0000000-0000-0000-0000-0000000000f1' $$,
  '23514', null, 'a chosen option needs a decision'
);
select throws_ok(
  $$ update public.knowledge_questions set outcome = 'bad' where id = 'b0000000-0000-0000-0000-0000000000f4' $$,
  '23514', null, 'an unknown outcome is rejected'
);

-- 21-22: dates do not go back
select throws_ok(
  $$ update public.knowledge_questions set applied_on = '2026-11-30' where id = 'b0000000-0000-0000-0000-0000000000f3' $$,
  '23514', null, 'the application cannot be before the decision'
);
select throws_ok(
  $$ update public.knowledge_questions set checked_on = '2026-12-01' where id = 'b0000000-0000-0000-0000-0000000000f4' $$,
  '23514', null, 'the check cannot be before the application'
);

-- 23-24: options of another question
select throws_ok(
  $$ update public.knowledge_questions set chosen_option_id = 'c0000000-0000-0000-0000-0000000000f1'
     where id = 'b0000000-0000-0000-0000-0000000000f2' $$,
  '23503', null, 'the chosen option must belong to the question'
);
select throws_ok(
  $$ update public.knowledge_questions set recommended_option_id = 'c0000000-0000-0000-0000-0000000000f3'
     where id = 'b0000000-0000-0000-0000-0000000000f1' $$,
  '23503', null, 'the recommended option must belong to the question'
);
select lives_ok(
  $$ update public.knowledge_questions set recommendation = 'r', recommended_option_id = 'c0000000-0000-0000-0000-0000000000f2'
     where id = 'b0000000-0000-0000-0000-0000000000f1' $$,
  'a question can recommend one of its own options'
);

-- 26-33: statements and options
select throws_ok(
  $$ insert into public.knowledge_statements (question_id, position, statement, basis)
     values ('b0000000-0000-0000-0000-0000000000f1', 4, 's', 'read') $$,
  '23514', null, 'a read statement needs its source title'
);
select throws_ok(
  $$ insert into public.knowledge_statements (question_id, position, statement, basis)
     values ('b0000000-0000-0000-0000-0000000000f1', 4, 's', 'observed') $$,
  '23514', null, 'an observed statement needs evidence'
);
select throws_ok(
  $$ insert into public.knowledge_statements (question_id, position, statement, basis, source_url)
     values ('b0000000-0000-0000-0000-0000000000f1', 4, 's', 'claimed', 'ftp://x') $$,
  '23514', null, 'the source url must be http or https'
);
select throws_ok(
  $$ insert into public.knowledge_statements (question_id, position, statement, basis)
     values ('b0000000-0000-0000-0000-0000000000f1', 4, 's', 'nope') $$,
  '23514', null, 'an unknown basis is rejected'
);
select throws_ok(
  $$ insert into public.knowledge_statements (question_id, position, statement, basis)
     values ('b0000000-0000-0000-0000-0000000000f1', 1, 's', 'claimed') $$,
  '23505', null, 'two statements of a question cannot share a position'
);
select lives_ok(
  $$ insert into public.knowledge_statements (question_id, position, statement, basis, source_title, source_url, source_date)
     values ('b0000000-0000-0000-0000-0000000000f1', 4, 's', 'read', 'Nielsen', 'https://nngroup.com/x', 'revisado en 2024') $$,
  'a read statement with its source is valid'
);
select throws_ok(
  $$ insert into public.knowledge_options (question_id, position, label)
     values ('b0000000-0000-0000-0000-0000000000f1', 1, 'repetida') $$,
  '23505', null, 'two options of a question cannot share a position'
);
select throws_ok(
  $$ insert into public.knowledge_options (question_id, position, label)
     values ('b0000000-0000-0000-0000-0000000000f1', 0, 'cero') $$,
  '23514', null, 'a position starts at 1'
);

-- 34-37: history is not deleted by accident
select throws_ok(
  $$ delete from public.research_projects where id = '20000000-0000-0000-0000-0000000000f1' $$,
  '23503', null, 'a project with questions cannot be deleted'
);
select throws_ok(
  $$ delete from public.knowledge_options where id = 'c0000000-0000-0000-0000-0000000000f3' $$,
  '23503', null, 'a chosen option cannot be deleted'
);
select throws_ok(
  $$ delete from public.knowledge_options where id = 'c0000000-0000-0000-0000-0000000000f2' $$,
  '23503', null, 'a recommended option cannot be deleted'
);
select lives_ok(
  $$ delete from public.knowledge_options where id = 'c0000000-0000-0000-0000-0000000000f1' $$,
  'an option that is neither chosen nor recommended can be deleted'
);

-- 38-45: view
select is(
  (select array_agg(status order by position) from public.v_knowledge_questions
   where project_id = '20000000-0000-0000-0000-0000000000f1'),
  array['open', 'decided', 'applied', 'checked'], 'the status is computed from what is recorded'
);
select is(
  (select array[statements, observed_statements, read_statements, inferred_statements, claimed_statements, options]::int[]
   from public.v_knowledge_questions where question_id = 'b0000000-0000-0000-0000-0000000000f1'),
  array[4, 1, 2, 0, 1, 1], 'the view counts statements by basis and options'
);
select is(
  (select project_key from public.v_knowledge_questions where question_id = 'b0000000-0000-0000-0000-0000000000f1'),
  'CON-1', 'the view carries the project key'
);
select hasnt_column('public', 'knowledge_questions', 'review_on', 'questions have no review date: checked_on says when the result was checked');
select hasnt_column('public', 'v_knowledge_questions', 'review_on', 'the view has no review date');

-- 41-42: deleting a question deletes its statements and options (even a chosen one)
select lives_ok(
  $$ delete from public.knowledge_questions where id = 'b0000000-0000-0000-0000-0000000000f2' $$,
  'a question with a chosen option can be deleted'
);
select is(
  (select count(*) from (
     select id from public.knowledge_options where question_id = 'b0000000-0000-0000-0000-0000000000f2') t),
  0::bigint, 'its options go with it'
);
delete from public.knowledge_questions where id = 'b0000000-0000-0000-0000-0000000000f1';
select is(
  (select count(*) from public.knowledge_statements where question_id = 'b0000000-0000-0000-0000-0000000000f1'),
  0::bigint, 'its statements go with it'
);

-- deleting the user deletes everything
reset role;
delete from auth.users where id = '10000000-0000-0000-0000-0000000000f1';
select is(
  (select count(*) from (
     select id from public.knowledge_questions where owner_id = '10000000-0000-0000-0000-0000000000f1'
     union all select id from public.knowledge_statements where owner_id = '10000000-0000-0000-0000-0000000000f1'
     union all select id from public.knowledge_options where owner_id = '10000000-0000-0000-0000-0000000000f1') t),
  0::bigint, 'deleting the user deletes their rows in the new tables'
);

select * from finish();
rollback;
