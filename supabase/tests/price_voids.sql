-- A mistyped price is voided with a reason (decided 2026-12-08, CON-1 question 3): it is never
-- edited or deleted, the void is final, and a voided price leaves every cost and latest price.
begin;

select plan(32);

insert into auth.users (id, raw_app_meta_data, raw_user_meta_data) values
  ('10000000-0000-0000-0000-0000000000e1', '{}', '{}'),
  ('10000000-0000-0000-0000-0000000000e2', '{}', '{}');

select is(
  (select count(*) from unnest(array['anon', 'authenticated', 'service_role']) r(role)
   where has_function_privilege(r.role, 'public.guard_price_void()', 'execute')),
  0::bigint,
  'no API role can call the void trigger function'
);

-- User E1: cacao costs 0.20/g from January and, by mistake, 0.30/g from June.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true);

insert into public.research_projects (id, title) values ('20000000-0000-0000-0000-0000000000e1', 'Voids');
insert into public.suppliers (id, name) values
  ('70000000-0000-0000-0000-0000000000e1', 'Colmado A'),
  ('70000000-0000-0000-0000-0000000000e2', 'Colmado B');
insert into public.products (id, brand, name, package_size, unit) values
  ('30000000-0000-0000-0000-0000000000e1', 'Cacao Co', 'Cacao', 500, 'g'),
  ('30000000-0000-0000-0000-0000000000e2', 'Milk Co', 'Leche', 1000, 'ml'),
  ('30000000-0000-0000-0000-0000000000e3', 'Gone', 'Canela', 50, 'g'),
  ('30000000-0000-0000-0000-0000000000e4', 'Gone', 'Clavo', 50, 'g');
insert into public.product_prices (id, product_id, supplier_id, price, observed_on) values
  ('60000000-0000-0000-0000-0000000000e1', '30000000-0000-0000-0000-0000000000e1', null, 100, '2026-01-01'),
  ('60000000-0000-0000-0000-0000000000e2', '30000000-0000-0000-0000-0000000000e1', null, 150, '2026-06-01'),
  ('60000000-0000-0000-0000-0000000000e3', '30000000-0000-0000-0000-0000000000e2', null, 80, '2026-01-01'),
  ('60000000-0000-0000-0000-0000000000e4', '30000000-0000-0000-0000-0000000000e3', null, 10, '2026-01-01'),
  ('60000000-0000-0000-0000-0000000000e5', '30000000-0000-0000-0000-0000000000e4', '70000000-0000-0000-0000-0000000000e1', 10, '2026-01-01'),
  ('60000000-0000-0000-0000-0000000000e6', '30000000-0000-0000-0000-0000000000e4', null, 12, '2026-02-01');
insert into public.formulations (id, project_id, code, servings)
values ('40000000-0000-0000-0000-0000000000e1', '20000000-0000-0000-0000-0000000000e1', 'F01', 2);
insert into public.formulation_ingredients (formulation_id, product_id, quantity) values
  ('40000000-0000-0000-0000-0000000000e1', '30000000-0000-0000-0000-0000000000e1', 50),
  ('40000000-0000-0000-0000-0000000000e1', '30000000-0000-0000-0000-0000000000e2', 500);
insert into public.experiments (id, formulation_id, status, performed_on)
values ('50000000-0000-0000-0000-0000000000e1', '40000000-0000-0000-0000-0000000000e1', 'completed', '2026-07-01');

-- Before the void the wrong price counts everywhere.
select is(
  (select total_cost from public.v_formulation_cost where code = 'F01'),
  55::numeric,
  'before the void, the recipe costs with the wrong price (50 g x 0.30 + 500 ml x 0.08)'
);
select is(
  (select total_cost from public.v_experiment_summary where experiment_id = '50000000-0000-0000-0000-0000000000e1'),
  55::numeric,
  'before the void, the experiment costs with the wrong price'
);

-- Only the reason can be written, and only to void.
select throws_ok(
  $$ update public.product_prices set void_reason = null where id = '60000000-0000-0000-0000-0000000000e2' $$,
  '23514', 'only voiding is allowed on a price; add a new price to correct it',
  'a price update without a reason is refused'
);
select throws_ok(
  $$ update public.product_prices set void_reason = '   ' where id = '60000000-0000-0000-0000-0000000000e2' $$,
  '23514', null,
  'a blank reason does not void'
);
select throws_ok(
  $$ update public.product_prices set price = 1 where id = '60000000-0000-0000-0000-0000000000e2' $$,
  '42501', null,
  'a price amount cannot be edited'
);
select throws_ok(
  $$ update public.product_prices set observed_on = '2026-01-02' where id = '60000000-0000-0000-0000-0000000000e2' $$,
  '42501', null,
  'a price date cannot be edited'
);
select throws_ok(
  $$ update public.product_prices set supplier_id = '70000000-0000-0000-0000-0000000000e1'
     where id = '60000000-0000-0000-0000-0000000000e2' $$,
  '42501', null,
  'a price supplier cannot be edited'
);
select throws_ok(
  $$ update public.product_prices set notes = 'x' where id = '60000000-0000-0000-0000-0000000000e2' $$,
  '42501', null,
  'price notes cannot be edited'
);
select throws_ok(
  $$ update public.product_prices set void_reason = 'typo', voided_on = '2020-01-01'
     where id = '60000000-0000-0000-0000-0000000000e2' $$,
  '42501', null,
  'a person cannot choose the void date'
);
select throws_ok(
  $$ delete from public.product_prices where id = '60000000-0000-0000-0000-0000000000e2' $$,
  '42501', null,
  'a price cannot be deleted'
);

-- A price cannot be born voided, and normal inserts still work.
select throws_ok(
  $$ insert into public.product_prices (product_id, price, void_reason)
     values ('30000000-0000-0000-0000-0000000000e2', 1, 'born voided') $$,
  '23514', 'a new price cannot be voided; void it after it exists',
  'a price cannot be inserted with a void reason'
);
select throws_ok(
  $$ insert into public.product_prices (product_id, price, voided_on)
     values ('30000000-0000-0000-0000-0000000000e2', 1, '2020-01-01') $$,
  '23514', 'a new price cannot be voided; void it after it exists',
  'a price cannot be inserted with a void date'
);
select lives_ok(
  $$ insert into public.product_prices (product_id, price, observed_on)
     values ('30000000-0000-0000-0000-0000000000e2', 80, '2026-02-01') $$,
  'a normal price insert still works'
);
select lives_ok(
  $$ select public.add_product_price('30000000-0000-0000-0000-0000000000e2', 80, '2026-02-02', 'Colmado C') $$,
  'add_product_price still works'
);

-- Another user cannot void my price (RLS hides the row: no error, no change).
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000e2","role":"authenticated"}', true);
update public.product_prices set void_reason = 'hacked' where id = '60000000-0000-0000-0000-0000000000e2';
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true);
select is(
  (select void_reason from public.product_prices where id = '60000000-0000-0000-0000-0000000000e2'),
  null,
  'another user cannot void my price'
);

-- The owner voids the wrong price.
-- A session zone whose day always differs from Santo Domingo's (UTC+14 from 06:00 there, UTC-12 before 08:00),
-- so the void day must come from Santo Domingo, like the app's, at any hour.
select set_config('timezone', case when extract(hour from now() at time zone 'America/Santo_Domingo') < 6 then 'Etc/GMT+12' else 'Etc/GMT-14' end, true);
select isnt(current_date, (now() at time zone 'America/Santo_Domingo')::date, 'the session day differs from Santo Domingo''s');
select lives_ok(
  $$ update public.product_prices set void_reason = 'typo: it was 100, not 150'
     where id = '60000000-0000-0000-0000-0000000000e2' $$,
  'the owner voids a price with a reason'
);
select is(
  (select voided_on from public.product_prices where id = '60000000-0000-0000-0000-0000000000e2'),
  (now() at time zone 'America/Santo_Domingo')::date,
  'the void date is today in Santo Domingo'
);
select throws_ok(
  $$ update public.product_prices set void_reason = null where id = '60000000-0000-0000-0000-0000000000e2' $$,
  '23514', 'a voided price is final; add a new price instead',
  'a void cannot be undone'
);
select throws_ok(
  $$ update public.product_prices set void_reason = 'other' where id = '60000000-0000-0000-0000-0000000000e2' $$,
  '23514', 'a voided price is final; add a new price instead',
  'the reason of a voided price cannot change'
);

-- A voided price stays in the history and leaves every cost.
select is(
  (select array[count(*), count(voided_on)] from public.v_price_history
   where product_id = '30000000-0000-0000-0000-0000000000e1'),
  array[2::bigint, 1::bigint],
  'the history lists the voided price next to the valid one'
);
select is(
  (select void_reason from public.v_price_history where price_id = '60000000-0000-0000-0000-0000000000e2'),
  'typo: it was 100, not 150',
  'the history shows the reason of the void'
);
select is(
  (select price from public.v_product_unit_cost where product_id = '30000000-0000-0000-0000-0000000000e1'),
  100::numeric,
  'the latest price skips the voided one'
);
select is(
  (select total_cost from public.v_formulation_cost where code = 'F01'),
  50::numeric,
  'the recipe costs with the previous valid price (50 g x 0.20 + 500 ml x 0.08)'
);
select is(
  (select total_cost from public.v_experiment_summary where experiment_id = '50000000-0000-0000-0000-0000000000e1'),
  50::numeric,
  'the experiment costs with the last valid price on or before its date'
);
select is(
  (select jsonb_array_length(p -> 'prices')
   from public.v_research_context c, jsonb_array_elements(c.context -> 'products') p
   where c.project_id = '20000000-0000-0000-0000-0000000000e1'
     and p ->> 'id' = '30000000-0000-0000-0000-0000000000e1'),
  1,
  'the research context leaves the voided price out'
);

-- Referential actions still work: they run as the table owner and a void stays final.
select lives_ok(
  $$ delete from public.products where id = '30000000-0000-0000-0000-0000000000e3' $$,
  'deleting a product still deletes its prices (cascade)'
);
select is(
  (select count(*) from public.product_prices where product_id = '30000000-0000-0000-0000-0000000000e3'),
  0::bigint,
  'the deleted product leaves no prices behind'
);
update public.product_prices set void_reason = 'wrong supplier'
where id = '60000000-0000-0000-0000-0000000000e5';
select throws_ok(
  $$ delete from public.suppliers where id = '70000000-0000-0000-0000-0000000000e1' $$,
  '23503', null, 'a supplier with a voided price is not deleted (it is merged)'
);
select is(
  (select row(supplier_id, void_reason)::text from public.product_prices
   where id = '60000000-0000-0000-0000-0000000000e5'),
  '(70000000-0000-0000-0000-0000000000e1,"wrong supplier")',
  'the price keeps its supplier and its void'
);

-- Even the table owner cannot choose the date; the trigger sets it.
reset role;
update public.product_prices set void_reason = 'owner role', voided_on = '2020-01-01'
where id = '60000000-0000-0000-0000-0000000000e6';
select is(
  (select voided_on from public.product_prices where id = '60000000-0000-0000-0000-0000000000e6'),
  (now() at time zone 'America/Santo_Domingo')::date,
  'a chosen void date is replaced by today in Santo Domingo'
);

select * from finish();
rollback;
