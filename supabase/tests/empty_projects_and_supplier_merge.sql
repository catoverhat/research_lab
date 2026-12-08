-- Decided 2026-12-08 (CON-1 question 5): only an empty project is deleted and its key never comes
-- back; a supplier with prices is not deleted but merged into the right one (the only time a price changes).
begin;

select plan(49);

insert into auth.users (id, raw_app_meta_data, raw_user_meta_data) values
  ('10000000-0000-0000-0000-0000000000a1', '{}', '{}'),
  ('10000000-0000-0000-0000-0000000000a2', '{}', '{}');

-- The counter of keys is not for the API: lowering it would reuse a key.
select is(
  (select count(*) from unnest(array['anon', 'authenticated']) r(role)
   where has_table_privilege(r.role, 'public.project_key_counters', 'select, insert, update, delete')),
  0::bigint,
  'neither anon nor authenticated touches the key counters'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.project_key_counters'::regclass),
  'the key counters have RLS on'
);
select ok(
  not has_function_privilege('anon', 'public.merge_suppliers(uuid, uuid)', 'execute')
    and not has_function_privilege('service_role', 'public.merge_suppliers(uuid, uuid)', 'execute')
    and has_function_privilege('authenticated', 'public.merge_suppliers(uuid, uuid)', 'execute'),
  'only authenticated merges suppliers'
);

-- A1: one project per kind of data, and an empty one.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

insert into public.research_projects (id, title) values
  ('20000000-0000-0000-0000-0000000000a1', 'Con receta'),
  ('20000000-0000-0000-0000-0000000000a2', 'Con hipotesis'),
  ('20000000-0000-0000-0000-0000000000a3', 'Con hallazgo'),
  ('20000000-0000-0000-0000-0000000000a4', 'Con informe'),
  ('20000000-0000-0000-0000-0000000000a5', 'Con fuente'),
  ('20000000-0000-0000-0000-0000000000a6', 'Con adjunto'),
  ('20000000-0000-0000-0000-0000000000a7', 'Vacio');
insert into public.formulations (project_id, code) values ('20000000-0000-0000-0000-0000000000a1', 'F01');
insert into public.hypotheses (project_id, statement) values ('20000000-0000-0000-0000-0000000000a2', 'h');
insert into public.findings (project_id, statement, evidence_level)
values ('20000000-0000-0000-0000-0000000000a3', 'f', 'preliminary');
insert into public.research_reports (project_id, version, title, content_md)
values ('20000000-0000-0000-0000-0000000000a4', 1, 'r', 'x');
insert into public.sources (project_id, kind, title) values ('20000000-0000-0000-0000-0000000000a5', 'other', 's');
insert into public.attachments (project_id, kind, storage_path)
values ('20000000-0000-0000-0000-0000000000a6', 'photo', '10000000-0000-0000-0000-0000000000a1/x.png');

select throws_ok($$ delete from public.research_projects where id = '20000000-0000-0000-0000-0000000000a1' $$,
  '23503', null, 'a project with a recipe is not deleted');
select throws_ok($$ delete from public.research_projects where id = '20000000-0000-0000-0000-0000000000a2' $$,
  '23503', null, 'a project with a hypothesis is not deleted');
select throws_ok($$ delete from public.research_projects where id = '20000000-0000-0000-0000-0000000000a3' $$,
  '23503', null, 'a project with a finding is not deleted');
select throws_ok($$ delete from public.research_projects where id = '20000000-0000-0000-0000-0000000000a4' $$,
  '23503', null, 'a project with a report is not deleted');
select throws_ok($$ delete from public.research_projects where id = '20000000-0000-0000-0000-0000000000a5' $$,
  '23503', null, 'a project with a source is not deleted');
select throws_ok($$ delete from public.research_projects where id = '20000000-0000-0000-0000-0000000000a6' $$,
  '23503', null, 'a project with an attachment is not deleted');
select lives_ok($$ delete from public.research_projects where id = '20000000-0000-0000-0000-0000000000a7' $$,
  'an empty project is deleted');

-- The key of a deleted project is never reused (the empty one was ALI-7, the last).
insert into public.research_projects (id, title) values ('20000000-0000-0000-0000-0000000000a8', 'Siguiente');
select is((select key from public.research_projects where id = '20000000-0000-0000-0000-0000000000a8'),
  'ALI-8', 'the key of the deleted last project is not reused');
-- Same for another module, where the last project is the only one.
insert into public.research_projects (id, title, module) values ('20000000-0000-0000-0000-0000000000a9', 'Her', 'tools');
delete from public.research_projects where id = '20000000-0000-0000-0000-0000000000a9';
insert into public.research_projects (id, title, module) values ('20000000-0000-0000-0000-0000000000aa', 'Her 2', 'tools');
select is((select key from public.research_projects where id = '20000000-0000-0000-0000-0000000000aa'),
  'HER-2', 'a module with no projects left does not start over either');

-- Suppliers: A with a valid and a voided price, B with one, C with none, D for a rename.
insert into public.suppliers (id, name) values
  ('70000000-0000-0000-0000-0000000000a1', 'Colmado mal escrito'),
  ('70000000-0000-0000-0000-0000000000a2', 'Colmado bueno'),
  ('70000000-0000-0000-0000-0000000000a3', 'Sin precios');
insert into public.products (id, brand, name, package_size, unit)
values ('30000000-0000-0000-0000-0000000000a1', 'Marca', 'Cacao', 500, 'g');
insert into public.product_prices (id, product_id, supplier_id, price, observed_on) values
  ('60000000-0000-0000-0000-0000000000a1', '30000000-0000-0000-0000-0000000000a1', '70000000-0000-0000-0000-0000000000a1', 100, '2026-01-01'),
  ('60000000-0000-0000-0000-0000000000a2', '30000000-0000-0000-0000-0000000000a1', '70000000-0000-0000-0000-0000000000a1', 150, '2026-02-01'),
  ('60000000-0000-0000-0000-0000000000a3', '30000000-0000-0000-0000-0000000000a1', '70000000-0000-0000-0000-0000000000a2', 110, '2026-03-01');
update public.product_prices set void_reason = 'typo' where id = '60000000-0000-0000-0000-0000000000a2';

select throws_ok($$ delete from public.suppliers where id = '70000000-0000-0000-0000-0000000000a1' $$,
  '23503', null, 'a supplier with prices is not deleted');
select lives_ok($$ delete from public.suppliers where id = '70000000-0000-0000-0000-0000000000a3' $$,
  'a supplier without prices is deleted');
select lives_ok($$ update public.suppliers set name = 'Colmado malo' where id = '70000000-0000-0000-0000-0000000000a1' $$,
  'a supplier is renamed');
select throws_ok($$ update public.suppliers set name = 'Colmado bueno' where id = '70000000-0000-0000-0000-0000000000a1' $$,
  '23505', null, 'a rename onto an existing name is refused');

-- The price cannot be moved by hand, with or without a forged flag.
select throws_ok(
  $$ update public.product_prices set supplier_id = '70000000-0000-0000-0000-0000000000a2'
     where id = '60000000-0000-0000-0000-0000000000a1' $$,
  '42501', null, 'a direct update of a price supplier is still refused');
select set_config('research_lab.merging_suppliers', 'on', true);
select throws_ok(
  $$ update public.product_prices set supplier_id = '70000000-0000-0000-0000-0000000000a2'
     where id = '60000000-0000-0000-0000-0000000000a1' $$,
  '42501', null, 'a forged merge flag does not allow it');
select set_config('research_lab.merging_suppliers', 'off', true);

-- Merge errors.
select throws_ok(
  $$ select public.merge_suppliers('70000000-0000-0000-0000-0000000000a1', '70000000-0000-0000-0000-0000000000a1') $$,
  '23514', null, 'a supplier is not merged into itself');
select throws_ok(
  $$ select public.merge_suppliers('70000000-0000-0000-0000-0000000000a1', '70000000-0000-0000-0000-0000000000ff') $$,
  'P0002', null, 'merging into a supplier that does not exist is refused');
select throws_ok(
  $$ select public.merge_suppliers('70000000-0000-0000-0000-0000000000ff', '70000000-0000-0000-0000-0000000000a2') $$,
  'P0002', null, 'merging a supplier that does not exist is refused');

-- A2 owns a supplier: A1 cannot merge into it, and A2 cannot merge A1's.
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
insert into public.suppliers (id, name) values ('70000000-0000-0000-0000-0000000000b1', 'De otro');
select throws_ok(
  $$ select public.merge_suppliers('70000000-0000-0000-0000-0000000000a1', '70000000-0000-0000-0000-0000000000b1') $$,
  'P0002', null, 'another user cannot merge my supplier into theirs');
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select throws_ok(
  $$ select public.merge_suppliers('70000000-0000-0000-0000-0000000000b1', '70000000-0000-0000-0000-0000000000a2') $$,
  'P0002', null, 'I cannot merge another user''s supplier');
select throws_ok(
  $$ select public.merge_suppliers('70000000-0000-0000-0000-0000000000a1', '70000000-0000-0000-0000-0000000000b1') $$,
  'P0002', null, 'I cannot merge into another user''s supplier');

-- The merge: valid and voided prices go to the right supplier, the wrong one disappears.
select is(
  public.merge_suppliers('70000000-0000-0000-0000-0000000000a1', '70000000-0000-0000-0000-0000000000a2'),
  2,
  'the merge reports how many prices it moved'
);
select is((select count(*) from public.suppliers where id = '70000000-0000-0000-0000-0000000000a1'),
  0::bigint, 'the merged supplier is deleted');
select is((select count(*) from public.product_prices where supplier_id = '70000000-0000-0000-0000-0000000000a2'),
  3::bigint, 'the right supplier holds all the prices, valid and voided');
select is(
  (select row(void_reason, voided_on = (now() at time zone 'America/Santo_Domingo')::date, price)::text
   from public.product_prices where id = '60000000-0000-0000-0000-0000000000a2'),
  '(typo,t,150.00)',
  'a moved voided price keeps its void, its date and its amount'
);
select is((select count(*) from public.product_prices where void_reason is not null),
  1::bigint, 'the merge voids nothing and un-voids nothing');

-- The key counter is written by a security definer trigger: it must not trust a client's owner_id.
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000a2","role":"authenticated"}', true);
insert into public.research_projects (id, title) values ('20000000-0000-0000-0000-0000000000b2', 'De A2');
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select throws_ok(
  $$ insert into public.research_projects (owner_id, title) values ('10000000-0000-0000-0000-0000000000a2', 'Intruso') $$,
  '42501', null, 'a project for another owner is refused'
);
select throws_ok(
  $$ insert into public.research_projects (owner_id, title) values ('10000000-0000-0000-0000-0000000000ee', 'Fantasma') $$,
  '42501', null, 'a project for a user that does not exist is refused the same way'
);
reset role;
select is((select last_number from public.project_key_counters
           where owner_id = '10000000-0000-0000-0000-0000000000a2' and module = 'food'),
  1, 'the counter of another owner did not move');
set local role authenticated;
select throws_ok(
  $$ insert into public.research_projects (title, module) values ('Mal tipo', 'otro') $$,
  '23514', null, 'a project of an unknown type is refused'
);
insert into public.research_projects (id, title) values ('20000000-0000-0000-0000-0000000000b3', 'Sin hueco');
select is((select key from public.research_projects where id = '20000000-0000-0000-0000-0000000000b3'),
  'ALI-9', 'a failed insert does not use up a number');

-- The counter is not reachable for the API roles.
select throws_ok($$ select * from public.project_key_counters $$, '42501', null, 'authenticated cannot read the counters');
select throws_ok(
  $$ insert into public.project_key_counters (module, last_number) values ('food', 1) $$,
  '42501', null, 'authenticated cannot insert a counter');
select throws_ok($$ update public.project_key_counters set last_number = 1 $$,
  '42501', null, 'authenticated cannot lower a counter');
set local role anon;
select throws_ok($$ select * from public.project_key_counters $$, '42501', null, 'anon cannot read the counters');
select throws_ok(
  $$ insert into public.project_key_counters (owner_id, module, last_number)
     values ('10000000-0000-0000-0000-0000000000a1', 'food', 1) $$,
  '42501', null, 'anon cannot insert a counter');
select throws_ok($$ update public.project_key_counters set last_number = 1 $$,
  '42501', null, 'anon cannot lower a counter');
reset role;
select is(
  (select count(*) from unnest(array['select', 'insert', 'update', 'delete']) p(priv)
   where has_table_privilege('service_role', 'public.project_key_counters', p.priv)),
  0::bigint, 'service_role has no privilege on the counters either');
set local role authenticated;

-- Deleting needs the whole history to be empty: evaluations and questions also block it.
insert into public.tools (id, name, kind) values ('30000000-0000-0000-0000-0000000000b4', 'o/t', 'library');
insert into public.tool_evaluations (project_id, tool_id, question)
values ('20000000-0000-0000-0000-0000000000aa', '30000000-0000-0000-0000-0000000000b4', 'Vale?');
select throws_ok($$ delete from public.research_projects where id = '20000000-0000-0000-0000-0000000000aa' $$,
  '23503', null, 'a project with a tool evaluation is not deleted');
insert into public.research_projects (id, title, module) values ('20000000-0000-0000-0000-0000000000b5', 'Con pregunta', 'knowledge');
insert into public.knowledge_questions (project_id, position, question)
values ('20000000-0000-0000-0000-0000000000b5', 1, 'Que?');
select throws_ok($$ delete from public.research_projects where id = '20000000-0000-0000-0000-0000000000b5' $$,
  '23503', null, 'a project with a knowledge question is not deleted');

-- Outside the function not even the table owner moves a price.
reset role;
select throws_ok(
  $$ update public.product_prices set supplier_id = null where id = '60000000-0000-0000-0000-0000000000a1' $$,
  '23514', 'only voiding is allowed on a price; add a new price to correct it',
  'outside the merge not even the table owner changes a price supplier'
);

-- With the merge flag on, the table owner still cannot change anything but the supplier.
select set_config('research_lab.merging_suppliers', 'on', true);
select throws_ok(
  $$ update public.product_prices set price = 1 where id = '60000000-0000-0000-0000-0000000000a1' $$,
  '23514', 'only voiding is allowed on a price; add a new price to correct it',
  'the merge flag does not let the table owner change another column'
);
select set_config('research_lab.merging_suppliers', 'off', true);

-- Deleting the user still deletes everything, even with the new restrictions.
delete from auth.users where id = '10000000-0000-0000-0000-0000000000a1';
select is((select count(*) from public.research_projects where owner_id = '10000000-0000-0000-0000-0000000000a1'),
  0::bigint, 'deleting the user deletes their projects (with recipes, reports...)');
select is((select count(*) from public.project_key_counters where owner_id = '10000000-0000-0000-0000-0000000000a1'),
  0::bigint, 'deleting the user deletes their key counters');
select is((select count(*) from public.suppliers where owner_id = '10000000-0000-0000-0000-0000000000a1'),
  0::bigint, 'deleting the user deletes their suppliers');
select is((select count(*) from public.product_prices where product_id = '30000000-0000-0000-0000-0000000000a1'),
  0::bigint, 'deleting the user deletes their prices');

select * from finish();
rollback;
