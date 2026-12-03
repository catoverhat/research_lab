-- Project organization: short keys (ALI-1, HER-1), areas and the search view.
-- The key is assigned by the database and a project never changes type or key.
begin;

select plan(27);

insert into auth.users (id, raw_app_meta_data, raw_user_meta_data) values
  ('10000000-0000-0000-0000-0000000000f1', '{}', '{}'),
  ('10000000-0000-0000-0000-0000000000f2', '{}', '{}');

-- F1
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000f1","role":"authenticated"}', true);

insert into public.research_projects (id, title) values ('20000000-0000-0000-0000-0000000000f1', 'Primero');
insert into public.research_projects (id, title) values ('20000000-0000-0000-0000-0000000000f2', 'Segundo');
insert into public.research_projects (id, title, module) values ('20000000-0000-0000-0000-0000000000f3', 'Herramienta', 'tools');
-- the client cannot choose the key
insert into public.research_projects (id, title, key, key_number) values
  ('20000000-0000-0000-0000-0000000000f4', 'Tercero', 'ZZZ-99', 99);

-- 1-5: keys
select is((select key from public.research_projects where id = '20000000-0000-0000-0000-0000000000f1'),
  'ALI-1', 'the first food project is ALI-1');
select is((select key from public.research_projects where id = '20000000-0000-0000-0000-0000000000f2'),
  'ALI-2', 'the second food project is ALI-2');
select is((select key from public.research_projects where id = '20000000-0000-0000-0000-0000000000f3'),
  'HER-1', 'the first tools project is HER-1');
select is((select key || '/' || key_number from public.research_projects where id = '20000000-0000-0000-0000-0000000000f4'),
  'ALI-3/3', 'a key or number sent by the client is ignored');

select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000f2","role":"authenticated"}', true);
insert into public.research_projects (id, title) values ('20000000-0000-0000-0000-0000000000f5', 'De otro');
select is((select key from public.research_projects where id = '20000000-0000-0000-0000-0000000000f5'),
  'ALI-1', 'another user starts again at ALI-1');

-- 6-9: identity
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000f1","role":"authenticated"}', true);
select throws_ok(
  $$ update public.research_projects set module = 'tools' where id = '20000000-0000-0000-0000-0000000000f1' $$,
  '23514', null, 'a project does not change type');
select throws_ok(
  $$ update public.research_projects set key = 'ALI-9' where id = '20000000-0000-0000-0000-0000000000f1' $$,
  '23514', null, 'a project does not change key');
select throws_ok(
  $$ update public.research_projects set key_number = 9 where id = '20000000-0000-0000-0000-0000000000f1' $$,
  '23514', null, 'a project does not change key number');
select lives_ok(
  $$ update public.research_projects set title = 'Renombrado', status = 'paused' where id = '20000000-0000-0000-0000-0000000000f1' $$,
  'title and status can change');

-- 10: prefix
select throws_ok($$ select public.project_key_prefix('otro') $$, '23514', null, 'a type without prefix fails');

-- 11-16: areas
insert into public.areas (id, name) values ('a0000000-0000-0000-0000-0000000000f1', 'Cafe');
select throws_ok($$ insert into public.areas (name) values ('CAFE') $$,
  '23505', null, 'an area name is not repeated with other case');
select throws_ok($$ insert into public.areas (name) values ('') $$,
  '23514', null, 'an empty area name is rejected');
select throws_ok($$ insert into public.areas (name) values (' Cafe') $$,
  '23514', null, 'an area name with edge spaces is rejected');
update public.research_projects set area_id = 'a0000000-0000-0000-0000-0000000000f1'
  where id = '20000000-0000-0000-0000-0000000000f4';
select throws_ok($$ delete from public.areas where id = 'a0000000-0000-0000-0000-0000000000f1' $$,
  '23503', null, 'an area in use is not deleted');
select is((select count(*) from public.research_projects where id = '20000000-0000-0000-0000-0000000000f1' and area_id is null),
  1::bigint, 'a project without area works');
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000f2","role":"authenticated"}', true);
select lives_ok($$ insert into public.areas (name) values ('cafe') $$,
  'another owner can use the same area name');

-- 17-21: RLS (still F2)
select is((select count(*) from public.areas where name = 'Cafe'), 0::bigint, 'another user does not see the areas');
select is((select count(*) from public.v_project_list where id <> '20000000-0000-0000-0000-0000000000f5'),
  0::bigint, 'another user does not see the project list rows');
select throws_ok(
  $$ insert into public.areas (owner_id, name) values ('10000000-0000-0000-0000-0000000000f1', 'Intruso') $$,
  '42501', null, 'cannot create an area for another owner');

set local role anon;
select throws_ok($$ select * from public.areas $$, '42501', null, 'anon does not read areas');
select throws_ok($$ select * from public.v_project_list $$, '42501', null, 'anon does not read the project list');

-- 22-24: search
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000f1","role":"authenticated"}', true);
update public.research_projects set title = 'Café de Baní', objective = 'Cuál ÁREA' where id = '20000000-0000-0000-0000-0000000000f2';
select is((select count(*) from public.v_project_list where search_text like '%cafe de bani%'),
  1::bigint, 'the title is found without accents or case');
select is((select count(*) from public.v_project_list where search_text like '%ali-3%' and search_text like '%cafe%'),
  1::bigint, 'the key and the area name are searchable');
select is((select key from public.v_project_list where id = '20000000-0000-0000-0000-0000000000f4'),
  'ALI-3', 'the list exposes the key');

-- 25-26: deleting the user deletes areas and projects
reset role;
delete from auth.users where id = '10000000-0000-0000-0000-0000000000f1';
select is((select count(*) from public.areas where owner_id = '10000000-0000-0000-0000-0000000000f1'),
  0::bigint, 'deleting the user deletes their areas');
select is((select count(*) from public.research_projects where owner_id = '10000000-0000-0000-0000-0000000000f1'),
  0::bigint, 'deleting the user deletes their projects');

-- 27: a placeholder key never stays (trigger off, as postgres)
alter table public.research_projects disable trigger assign_project_key;
select throws_ok(
  $$ insert into public.research_projects (owner_id, title) values ('10000000-0000-0000-0000-0000000000f2', 'Sin clave') $$,
  '23514', null, 'a project without an assigned key is rejected');
alter table public.research_projects enable trigger assign_project_key;

select * from finish();
rollback;
