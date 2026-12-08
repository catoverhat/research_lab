-- Decided 2026-12-08 (CON-1 question 6): a hypothesis is written before the result and not rewritten
-- afterwards. Once a recorded (completed or failed) experiment tests it, its statement and rationale
-- are frozen (its verdict is not); it is deleted only while no experiment points at it.
begin;

select plan(36);

insert into auth.users (id, raw_app_meta_data, raw_user_meta_data) values
  ('10000000-0000-0000-0000-0000000000d1', '{}', '{}'),
  ('10000000-0000-0000-0000-0000000000d2', '{}', '{}');

select is(
  (select count(*) from unnest(array['anon', 'authenticated', 'service_role']) r(role)
   where has_function_privilege(r.role, 'public.freeze_tested_hypotheses()', 'execute')),
  0::bigint,
  'no API role can call the freeze trigger function'
);

-- D1: a hypothesis per case, and one recipe to test them with.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000d1","role":"authenticated"}', true);

insert into public.research_projects (id, title) values ('20000000-0000-0000-0000-0000000000d1', 'Hipotesis');
insert into public.formulations (id, project_id, code)
values ('40000000-0000-0000-0000-0000000000d1', '20000000-0000-0000-0000-0000000000d1', 'F01');
insert into public.hypotheses (id, project_id, statement, rationale) values
  ('70000000-0000-0000-0000-0000000000d1', '20000000-0000-0000-0000-0000000000d1', 'Sin experimentos', 'porque si'),
  ('70000000-0000-0000-0000-0000000000d2', '20000000-0000-0000-0000-0000000000d1', 'Solo planificado', 'porque si'),
  ('70000000-0000-0000-0000-0000000000d3', '20000000-0000-0000-0000-0000000000d1', 'Realizado', 'porque si'),
  ('70000000-0000-0000-0000-0000000000d4', '20000000-0000-0000-0000-0000000000d1', 'Fallido', 'porque si');
insert into public.experiments (id, formulation_id, hypothesis_id, status, performed_on) values
  ('50000000-0000-0000-0000-0000000000d2', '40000000-0000-0000-0000-0000000000d1', '70000000-0000-0000-0000-0000000000d2', 'planned', null),
  ('50000000-0000-0000-0000-0000000000d3', '40000000-0000-0000-0000-0000000000d1', '70000000-0000-0000-0000-0000000000d3', 'completed', '2026-03-01'),
  ('50000000-0000-0000-0000-0000000000d4', '40000000-0000-0000-0000-0000000000d1', '70000000-0000-0000-0000-0000000000d4', 'failed', '2026-03-02');

-- Until an experiment is recorded, it is edited.
select lives_ok(
  $$ update public.hypotheses set statement = 'Reescrita', rationale = 'otro'
     where id = '70000000-0000-0000-0000-0000000000d1' $$,
  'a hypothesis without experiments is edited'
);
select lives_ok(
  $$ update public.hypotheses set statement = 'Reescrita', rationale = 'otro'
     where id = '70000000-0000-0000-0000-0000000000d2' $$,
  'a hypothesis with only a planned experiment is edited'
);

-- Once tested, it is frozen.
select throws_ok(
  $$ update public.hypotheses set statement = 'Reescrita' where id = '70000000-0000-0000-0000-0000000000d3' $$,
  '23514', 'hypothesis already tested by a recorded experiment: its statement and rationale cannot change',
  'the statement of a hypothesis with a completed experiment is frozen'
);
select throws_ok(
  $$ update public.hypotheses set statement = 'Reescrita' where id = '70000000-0000-0000-0000-0000000000d4' $$,
  '23514', 'hypothesis already tested by a recorded experiment: its statement and rationale cannot change',
  'the statement of a hypothesis with a failed experiment is frozen'
);
select throws_ok(
  $$ update public.hypotheses set rationale = 'otro' where id = '70000000-0000-0000-0000-0000000000d3' $$,
  '23514', null, 'the rationale of a tested hypothesis is frozen too'
);
select throws_ok(
  $$ update public.hypotheses set statement = 'Reescrita', status = 'supported'
     where id = '70000000-0000-0000-0000-0000000000d3' $$,
  '23514', null, 'a verdict does not smuggle in a new statement'
);
select is(
  (select statement from public.hypotheses where id = '70000000-0000-0000-0000-0000000000d3'),
  'Realizado', 'the frozen statement is untouched'
);

-- The verdict always changes, and setting the same text is not a change.
select lives_ok(
  $$ update public.hypotheses set status = 'supported' where id = '70000000-0000-0000-0000-0000000000d3' $$,
  'the verdict of a tested hypothesis changes'
);
select lives_ok(
  $$ update public.hypotheses set statement = statement, status = 'refuted'
     where id = '70000000-0000-0000-0000-0000000000d4' $$,
  'saving the same statement with a new verdict is allowed'
);

-- A recorded experiment keeps the hypothesis it tested: it can gain one it lacked, never change
-- or lose it (else: unlink, edit the hypothesis, link it again).
insert into public.experiments (id, formulation_id, status, performed_on)
values ('50000000-0000-0000-0000-0000000000d5', '40000000-0000-0000-0000-0000000000d1', 'completed', '2026-03-03');
select throws_ok(
  $$ update public.experiments set hypothesis_id = '70000000-0000-0000-0000-0000000000d1'
     where id = '50000000-0000-0000-0000-0000000000d3' $$,
  '23514', 'experiment already recorded: the hypothesis it tested cannot change',
  'a completed experiment cannot change its hypothesis'
);
select throws_ok(
  $$ update public.experiments set hypothesis_id = '70000000-0000-0000-0000-0000000000d1'
     where id = '50000000-0000-0000-0000-0000000000d4' $$,
  '23514', null, 'a failed experiment cannot change its hypothesis'
);
select throws_ok(
  $$ update public.experiments set hypothesis_id = null where id = '50000000-0000-0000-0000-0000000000d3' $$,
  '23514', null, 'a completed experiment cannot unlink its hypothesis (the loophole fails at its first step)'
);
select throws_ok(
  $$ update public.experiments set hypothesis_id = null where id = '50000000-0000-0000-0000-0000000000d4' $$,
  '23514', null, 'a failed experiment cannot unlink its hypothesis'
);
select is(
  (select hypothesis_id from public.experiments where id = '50000000-0000-0000-0000-0000000000d3'),
  '70000000-0000-0000-0000-0000000000d3'::uuid,
  'so the experiment still points at its hypothesis after the attempt'
);
select lives_ok(
  $$ update public.experiments set hypothesis_id = '70000000-0000-0000-0000-0000000000d2'
     where id = '50000000-0000-0000-0000-0000000000d5' $$,
  'a recorded experiment with no hypothesis can be linked to one it forgot'
);
select lives_ok(
  $$ update public.experiments set hypothesis_id = '70000000-0000-0000-0000-0000000000d1'
     where id = '50000000-0000-0000-0000-0000000000d2' $$,
  'a planned experiment changes its hypothesis freely'
);
select lives_ok(
  $$ update public.experiments set hypothesis_id = null where id = '50000000-0000-0000-0000-0000000000d2' $$,
  'a planned experiment clears its hypothesis freely'
);
update public.experiments set hypothesis_id = '70000000-0000-0000-0000-0000000000d2'
where id = '50000000-0000-0000-0000-0000000000d2';

select lives_ok(
  $$ insert into public.experiments (id, formulation_id, status, performed_on)
     values ('50000000-0000-0000-0000-0000000000d6', '40000000-0000-0000-0000-0000000000d1', 'failed', '2026-03-04') $$,
  'a failed experiment is recorded without a hypothesis'
);
select lives_ok(
  $$ update public.experiments set hypothesis_id = '70000000-0000-0000-0000-0000000000d2'
     where id = '50000000-0000-0000-0000-0000000000d6' $$,
  'a failed experiment without a hypothesis gains one'
);

-- Moving a planned experiment to completed is what freezes its hypothesis.
insert into public.hypotheses (id, project_id, statement)
values ('70000000-0000-0000-0000-0000000000d6', '20000000-0000-0000-0000-0000000000d1', 'Se prueba despues');
insert into public.experiments (id, formulation_id, hypothesis_id)
values ('50000000-0000-0000-0000-0000000000d7', '40000000-0000-0000-0000-0000000000d1', '70000000-0000-0000-0000-0000000000d6');
select lives_ok(
  $$ update public.hypotheses set statement = 'Mejor escrita' where id = '70000000-0000-0000-0000-0000000000d6' $$,
  'while its experiment is planned, the hypothesis is edited'
);
update public.experiments set status = 'completed', performed_on = '2026-03-05'
where id = '50000000-0000-0000-0000-0000000000d7';
select throws_ok(
  $$ update public.hypotheses set statement = 'Otra vez' where id = '70000000-0000-0000-0000-0000000000d6' $$,
  '23514', null, 'once its experiment is completed, the hypothesis is frozen'
);

-- The creation date seals the preregistration and the project does not move: not editable.
select throws_ok(
  $$ update public.hypotheses set created_at = now() where id = '70000000-0000-0000-0000-0000000000d2' $$,
  '42501', null, 'the creation date of a hypothesis does not change'
);
select throws_ok(
  $$ update public.hypotheses set project_id = '20000000-0000-0000-0000-0000000000d1'
     where id = '70000000-0000-0000-0000-0000000000d2' $$,
  '42501', null, 'the project of a hypothesis does not change'
);

-- Deleting: only without experiments (even a planned one blocks it).
select throws_ok($$ delete from public.hypotheses where id = '70000000-0000-0000-0000-0000000000d2' $$,
  '23503', null, 'a hypothesis with a planned experiment is not deleted');
select throws_ok($$ delete from public.hypotheses where id = '70000000-0000-0000-0000-0000000000d3' $$,
  '23503', null, 'a hypothesis with a completed experiment is not deleted');
select lives_ok($$ delete from public.hypotheses where id = '70000000-0000-0000-0000-0000000000d1' $$,
  'a hypothesis without experiments is deleted');

-- Deleting the experiment is the explicit way to undo it: the hypothesis is free again.
select lives_ok($$ delete from public.experiments where id = '50000000-0000-0000-0000-0000000000d3' $$,
  'a recorded experiment is deleted');
select lives_ok(
  $$ update public.hypotheses set statement = 'Reescrita' where id = '70000000-0000-0000-0000-0000000000d3' $$,
  'without its experiment the hypothesis is edited again'
);

-- D2 sees, edits and deletes nothing of D1; anon has no access.
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000d2","role":"authenticated"}', true);
select is((select count(*) from public.hypotheses), 0::bigint, 'another user does not read my hypotheses');
with u as (update public.hypotheses set status = 'refuted' returning 1),
     d as (delete from public.hypotheses returning 1)
select is((select count(*) from u) + (select count(*) from d), 0::bigint,
  'another user neither edits nor deletes my hypotheses');

-- An experiment cannot point at another user's hypothesis (it would block its deletion).
insert into public.research_projects (id, title) values ('20000000-0000-0000-0000-0000000000e1', 'De D2');
insert into public.formulations (id, project_id, code)
values ('40000000-0000-0000-0000-0000000000e1', '20000000-0000-0000-0000-0000000000e1', 'F01');
insert into public.experiments (id, formulation_id)
values ('50000000-0000-0000-0000-0000000000e1', '40000000-0000-0000-0000-0000000000e1');
select throws_ok(
  $$ insert into public.experiments (formulation_id, hypothesis_id)
     values ('40000000-0000-0000-0000-0000000000e1', '70000000-0000-0000-0000-0000000000d2') $$,
  '23503', null, 'an experiment is not created for another user''s hypothesis'
);
select throws_ok(
  $$ update public.experiments set hypothesis_id = '70000000-0000-0000-0000-0000000000d2'
     where id = '50000000-0000-0000-0000-0000000000e1' $$,
  '23503', null, 'an experiment is not linked to another user''s hypothesis'
);
set local role anon;
select throws_ok($$ select * from public.hypotheses $$, '42501', null, 'anon cannot read hypotheses');
select throws_ok($$ select * from public.experiments $$, '42501', null, 'anon cannot read experiments');
reset role;

-- Deleting the user still deletes everything, hypotheses and the experiments that test them.
delete from auth.users where id = '10000000-0000-0000-0000-0000000000d1';
select is(
  (select count(*) from public.hypotheses where owner_id = '10000000-0000-0000-0000-0000000000d1')
  + (select count(*) from public.experiments where owner_id = '10000000-0000-0000-0000-0000000000d1'),
  0::bigint, 'deleting the user deletes their hypotheses and experiments'
);

select * from finish();
rollback;
