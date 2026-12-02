-- Each sensory score says its scale (docs/scales.md): liking on the 9-point hedonic scale (1-9),
-- adjustment on the JAR scale (-2 = le falta mucho, 0 = justo, +2 = se pasa mucho). Whole points only.
begin;

select plan(17);

insert into auth.users (id, raw_app_meta_data, raw_user_meta_data) values
  ('10000000-0000-0000-0000-0000000000e1', '{}', '{}');

select has_column('public', 'sensory_evaluations', 'scale', 'each score names its scale');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true);

insert into public.research_projects (id, title) values ('20000000-0000-0000-0000-0000000000e1', 'Scales');
insert into public.formulations (id, project_id, code, version) values
  ('40000000-0000-0000-0000-0000000000e1', '20000000-0000-0000-0000-0000000000e1', 'F01', 1);
insert into public.experiments (id, formulation_id, status, performed_on) values
  ('50000000-0000-0000-0000-0000000000e1', '40000000-0000-0000-0000-0000000000e1', 'completed', '2026-03-01');

-- Hedonic: 1 to 9, whole points.
select lives_ok(
  $$ insert into public.sensory_evaluations (experiment_id, evaluator, attribute, scale, score) values
       ('50000000-0000-0000-0000-0000000000e1', 'ana', 'overall', 'hedonic', 9),
       ('50000000-0000-0000-0000-0000000000e1', 'luis', 'overall', 'hedonic', 1) $$,
  'hedonic scores go from 1 to 9'
);
select throws_ok(
  $$ insert into public.sensory_evaluations (experiment_id, evaluator, attribute, scale, score)
     values ('50000000-0000-0000-0000-0000000000e1', 'eva', 'overall', 'hedonic', 0) $$,
  '23514', null, 'hedonic has no 0'
);
select throws_ok(
  $$ insert into public.sensory_evaluations (experiment_id, evaluator, attribute, scale, score)
     values ('50000000-0000-0000-0000-0000000000e1', 'eva', 'overall', 'hedonic', 10) $$,
  '23514', null, 'hedonic has no 10'
);
select throws_ok(
  $$ insert into public.sensory_evaluations (experiment_id, evaluator, attribute, scale, score)
     values ('50000000-0000-0000-0000-0000000000e1', 'eva', 'overall', 'hedonic', 7.5) $$,
  '23514', null, 'hedonic has no half points: each point is a word'
);

-- JAR: -2 to +2, whole points.
select lives_ok(
  $$ insert into public.sensory_evaluations (experiment_id, evaluator, attribute, scale, score) values
       ('50000000-0000-0000-0000-0000000000e1', 'ana', 'dulzor', 'jar', -1),
       ('50000000-0000-0000-0000-0000000000e1', 'luis', 'dulzor', 'jar', 0),
       ('50000000-0000-0000-0000-0000000000e1', 'eva', 'dulzor', 'jar', 0),
       ('50000000-0000-0000-0000-0000000000e1', 'pia', 'dulzor', 'jar', 2) $$,
  'JAR scores go from -2 to +2'
);
select throws_ok(
  $$ insert into public.sensory_evaluations (experiment_id, evaluator, attribute, scale, score)
     values ('50000000-0000-0000-0000-0000000000e1', 'ana', 'sal', 'jar', 3) $$,
  '23514', null, 'JAR stops at +2'
);
select throws_ok(
  $$ insert into public.sensory_evaluations (experiment_id, evaluator, attribute, scale, score)
     values ('50000000-0000-0000-0000-0000000000e1', 'ana', 'sal', 'jar', 0.5) $$,
  '23514', null, 'JAR has no half points'
);

-- The scale is required, known, and the overall score is always liking.
select throws_ok(
  $$ insert into public.sensory_evaluations (experiment_id, evaluator, attribute, score)
     values ('50000000-0000-0000-0000-0000000000e1', 'ana', 'sal', 1) $$,
  '23502', null, 'a score without a scale cannot be read'
);
select throws_ok(
  $$ insert into public.sensory_evaluations (experiment_id, evaluator, attribute, scale, score)
     values ('50000000-0000-0000-0000-0000000000e1', 'ana', 'sal', 'likert', 1) $$,
  '23514', null, 'only known scales'
);
-- One attribute, one scale: liking attributes are hedonic, every other one is JAR.
select throws_ok(
  $$ insert into public.sensory_evaluations (experiment_id, evaluator, attribute, scale, score)
     values ('50000000-0000-0000-0000-0000000000e1', 'eva', 'overall', 'jar', 0) $$,
  '23514', null, 'the overall score is liking (hedonic), never JAR'
);
select throws_ok(
  $$ insert into public.sensory_evaluations (experiment_id, evaluator, attribute, scale, score)
     values ('50000000-0000-0000-0000-0000000000e1', 'eva', 'apariencia', 'jar', 0) $$,
  '23514', null, 'appearance is liking too'
);
select throws_ok(
  $$ insert into public.sensory_evaluations (experiment_id, evaluator, attribute, scale, score)
     values ('50000000-0000-0000-0000-0000000000e1', 'eva', 'dulzor', 'hedonic', 7) $$,
  '23514', null, 'any other attribute is adjustment: dulzor cannot be scored as liking next to a JAR dulzor'
);

-- Statistics: each row says its scale; JAR rows count the answers on each side of "justo".
select is(
  (select row(scale, evaluations, trim_scale(avg_score), too_little, just_right, too_much)::text
   from public.v_experiment_sensory
   where experiment_id = '50000000-0000-0000-0000-0000000000e1' and attribute = 'dulzor'),
  row('jar'::text, 4::bigint, 0.25::numeric, 1::bigint, 2::bigint, 1::bigint)::text,
  'JAR: 1 short, 2 just right, 1 over; mean +0.25'
);
select is(
  (select row(scale, too_little, just_right, too_much)::text
   from public.v_experiment_sensory
   where experiment_id = '50000000-0000-0000-0000-0000000000e1' and attribute = 'overall'),
  row('hedonic'::text, null::bigint, null::bigint, null::bigint)::text,
  'hedonic rows have no JAR counts (null, never 0)'
);
select is(
  (select scale from public.v_sensory_comparison
   where formulation_id = '40000000-0000-0000-0000-0000000000e1' and attribute = 'dulzor'),
  'jar',
  'the comparison per recipe keeps the scale'
);
select is(
  (select jsonb_path_query_first(context, '$.experiments[0].evaluations[*] ? (@.attribute == "overall").scale') #>> '{}'
   from public.v_research_context
   where project_id = '20000000-0000-0000-0000-0000000000e1'),
  'hedonic',
  'the AI export says the scale of every score'
);

select * from finish();

rollback;
