-- "Today" in the database is the day of Santo Domingo, like the app's (today() in src/shared/format.ts),
-- not the session's current_date (UTC in Supabase): the default price date and the cost of a planned experiment.
begin;

select plan(4);

insert into auth.users (id, raw_app_meta_data, raw_user_meta_data) values
  ('10000000-0000-0000-0000-0000000000f1', '{}', '{}');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-0000-0000-0000000000f1","role":"authenticated"}', true);

-- A session zone whose day always differs from Santo Domingo's (UTC+14 from 06:00 there, UTC-12 before 08:00).
select set_config('timezone', case when extract(hour from now() at time zone 'America/Santo_Domingo') < 6 then 'Etc/GMT+12' else 'Etc/GMT-14' end, true);
select isnt(current_date, (now() at time zone 'America/Santo_Domingo')::date, 'the session day differs from Santo Domingo''s');

insert into public.research_projects (id, title) values ('20000000-0000-0000-0000-0000000000f1', 'Today');
insert into public.products (id, brand, name, package_size, unit)
values ('30000000-0000-0000-0000-0000000000f1', 'Cacao Co', 'Cacao', 100, 'g');

-- Price A is old (1/g). Price B (2/g) is dated on the session's day when the session is ahead of
-- Santo Domingo (tomorrow for the DR: it must not count) and on Santo Domingo's day when it is behind (today: it counts).
insert into public.product_prices (product_id, price, observed_on) values
  ('30000000-0000-0000-0000-0000000000f1', 100, '2026-01-01'),
  ('30000000-0000-0000-0000-0000000000f1', 200,
   case when current_date > (now() at time zone 'America/Santo_Domingo')::date
        then current_date else (now() at time zone 'America/Santo_Domingo')::date end);
insert into public.formulations (id, project_id, code, servings)
values ('40000000-0000-0000-0000-0000000000f1', '20000000-0000-0000-0000-0000000000f1', 'F01', 1);
insert into public.formulation_ingredients (formulation_id, product_id, quantity)
values ('40000000-0000-0000-0000-0000000000f1', '30000000-0000-0000-0000-0000000000f1', 10);
insert into public.experiments (id, formulation_id, status)
values ('50000000-0000-0000-0000-0000000000f1', '40000000-0000-0000-0000-0000000000f1', 'planned');

select is(
  (select total_cost from public.v_experiment_summary where experiment_id = '50000000-0000-0000-0000-0000000000f1'),
  case when current_date > (now() at time zone 'America/Santo_Domingo')::date then 10::numeric else 20::numeric end,
  'a planned experiment costs with the prices up to today in Santo Domingo'
);

select lives_ok(
  $$ insert into public.product_prices (id, product_id, price)
     values ('60000000-0000-0000-0000-0000000000f1', '30000000-0000-0000-0000-0000000000f1', 150) $$,
  'a price can be inserted without a date'
);
select is(
  (select observed_on from public.product_prices where id = '60000000-0000-0000-0000-0000000000f1'),
  (now() at time zone 'America/Santo_Domingo')::date,
  'the default price date is today in Santo Domingo'
);

select * from finish();
rollback;
