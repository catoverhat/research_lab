-- "Today" came from current_date, the session's day (UTC in Supabase): between 20:00 and 24:00 in
-- the Dominican Republic it was already tomorrow. The default price date and the cost of a planned
-- experiment now use the day of Santo Domingo, like the app (today() in src/shared/format.ts).

alter table public.product_prices
  alter column observed_on set default (now() at time zone 'America/Santo_Domingo')::date;

create or replace view public.v_experiment_summary with (security_invoker = true) as
select
  e.id as experiment_id,
  e.formulation_id,
  f.project_id,
  f.code,
  f.version,
  e.hypothesis_id,
  e.status,
  e.performed_on,
  e.conditions,
  e.observations,
  cost.total_cost,
  cost.ingredients_without_price,
  sensory.evaluations,
  sensory.overall_score,
  f.servings,
  cost.total_cost / f.servings as cost_per_serving,
  e.baseline_experiment_id
from public.experiments e
join public.formulations f on f.id = e.formulation_id
cross join lateral (
  select
    sum(fi.quantity * price.unit_cost) as total_cost,
    count(*) filter (where price.unit_cost is null) as ingredients_without_price
  from public.formulation_ingredients fi
  join public.products p on p.id = fi.product_id
  left join lateral (
    select pp.price / p.package_size as unit_cost
    from public.product_prices pp
    where pp.product_id = fi.product_id
      and pp.voided_on is null
      and pp.observed_on <= coalesce(e.performed_on, (now() at time zone 'America/Santo_Domingo')::date)
    order by pp.observed_on desc, pp.created_at desc
    limit 1
  ) price on true
  where fi.formulation_id = e.formulation_id
) cost
cross join lateral (
  select
    count(*) as evaluations,
    avg(se.score) filter (where se.attribute = 'overall') as overall_score
  from public.sensory_evaluations se
  where se.experiment_id = e.id
) sensory;

-- create or replace keeps the existing grants; stated again so this file stands on its own.
revoke all on table public.v_experiment_summary from anon, authenticated;
grant select on table public.v_experiment_summary to authenticated;
