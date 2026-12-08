-- A mistyped price is voided with a reason, never edited or deleted (decided by the user on
-- 2026-12-08, CON-1 question 3). A voided price stays in the history marked as voided and stops
-- counting in every cost and "latest price". The void is final: if the wrong one is voided,
-- the price is added again. Until now "prices are only added" lived in the app alone.

alter table public.product_prices
  add column voided_on date,
  add column void_reason text,
  add constraint product_prices_void_pair check ((voided_on is null) = (void_reason is null)),
  add constraint product_prices_void_reason_not_blank check (void_reason is null or btrim(void_reason) <> '');

-- After inserting, the only thing a person can write is the reason (voided_on is set by the trigger).
-- Referential actions (cascade from a product, set null from a supplier or source) run as the
-- table owner, so they do not need these privileges.
revoke update, delete on table public.product_prices from authenticated;
grant update (void_reason) on table public.product_prices to authenticated;

create function public.guard_price_void()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- INSERT is table-wide for authenticated: a price cannot be born voided (or with a chosen date).
  if tg_op = 'INSERT' then
    if new.void_reason is not null or new.voided_on is not null then
      raise exception 'a new price cannot be voided; void it after it exists'
        using errcode = 'check_violation';
    end if;
    return new;
  end if;

  -- A nested update that only changes supplier_id or source_id is an FK action (set null when a
  -- supplier or source is deleted): it is not a void, and it must not be blocked.
  if pg_trigger_depth() > 1
     and (to_jsonb(new) - 'supplier_id' - 'source_id') = (to_jsonb(old) - 'supplier_id' - 'source_id') then
    return new;
  end if;

  if old.void_reason is not null then
    raise exception 'a voided price is final; add a new price instead'
      using errcode = 'check_violation';
  end if;

  if new.void_reason is null then
    raise exception 'only voiding is allowed on a price; add a new price to correct it'
      using errcode = 'check_violation';
  end if;

  new.voided_on := current_date;
  return new;
end;
$$;

revoke execute on function public.guard_price_void() from public, anon, authenticated, service_role;

create trigger guard_price_void
before insert or update on public.product_prices
for each row execute function public.guard_price_void();

-- ---------------------------------------------------------------------------
-- Views: the history keeps voided prices; costs and the AI context use only valid ones.
-- ---------------------------------------------------------------------------

-- New columns go last so the view can be replaced in place.
create or replace view public.v_price_history with (security_invoker = true) as
select
  pp.id as price_id,
  pp.product_id,
  p.brand,
  p.name as product,
  p.package_size,
  p.unit,
  s.name as supplier,
  pp.price,
  pp.currency,
  pp.observed_on,
  pp.in_stock,
  pp.price / p.package_size as unit_cost,
  pp.created_at,
  pp.voided_on,
  pp.void_reason
from public.product_prices pp
join public.products p on p.id = pp.product_id
left join public.suppliers s on s.id = pp.supplier_id;

-- Latest valid price per product. The columns are listed (not *) so the view keeps the shape
-- v_formulation_cost was built on, without the void columns.
create or replace view public.v_product_unit_cost with (security_invoker = true) as
select distinct on (product_id)
  price_id, product_id, brand, product, package_size, unit, supplier, price, currency,
  observed_on, in_stock, unit_cost, created_at
from public.v_price_history
where voided_on is null
order by product_id, observed_on desc, created_at desc;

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
      and pp.observed_on <= coalesce(e.performed_on, current_date)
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

create or replace view public.v_research_context with (security_invoker = true) as
select
  rp.id as project_id,
  jsonb_build_object(
    'exported_at', now(),
    'project', to_jsonb(rp),
    'hypotheses', coalesce((
      select jsonb_agg(to_jsonb(h) order by h.created_at)
      from public.hypotheses h
      where h.project_id = rp.id
    ), '[]'::jsonb),
    'findings', coalesce((
      select jsonb_agg(to_jsonb(fd) order by fd.created_at)
      from public.findings fd
      where fd.project_id = rp.id
    ), '[]'::jsonb),
    'formulations', coalesce((
      select jsonb_agg(
        to_jsonb(f) || jsonb_build_object(
          'ingredients', coalesce((
            select jsonb_agg(to_jsonb(fi) order by fi.created_at)
            from public.formulation_ingredients fi
            where fi.formulation_id = f.id
          ), '[]'::jsonb),
          'cost', (select to_jsonb(c) from public.v_formulation_cost c where c.formulation_id = f.id),
          'nutrition', (select to_jsonb(n) from public.v_formulation_nutrition n where n.formulation_id = f.id)
        )
        order by f.code, f.version
      )
      from public.formulations f
      where f.project_id = rp.id
    ), '[]'::jsonb),
    'experiments', coalesce((
      select jsonb_agg(
        to_jsonb(s) || jsonb_build_object(
          'evaluations', coalesce((
            select jsonb_agg(to_jsonb(se) order by se.evaluator, se.attribute)
            from public.sensory_evaluations se
            where se.experiment_id = s.experiment_id
          ), '[]'::jsonb)
        )
        order by s.performed_on nulls last
      )
      from public.v_experiment_summary s
      where s.project_id = rp.id
    ), '[]'::jsonb),
    'products', coalesce((
      select jsonb_agg(
        to_jsonb(p) || jsonb_build_object(
          'nutrition', (select to_jsonb(n) from public.product_nutrition n where n.product_id = p.id),
          'prices', coalesce((
            select jsonb_agg(to_jsonb(ph) order by ph.observed_on, ph.created_at)
            from public.v_price_history ph
            where ph.product_id = p.id
              and ph.voided_on is null
          ), '[]'::jsonb)
        )
        order by p.brand, p.name
      )
      from public.products p
      where p.id in (
        select fi.product_id
        from public.formulation_ingredients fi
        join public.formulations f on f.id = fi.formulation_id
        where f.project_id = rp.id
      )
    ), '[]'::jsonb),
    'sources', coalesce((
      select jsonb_agg(to_jsonb(src) order by src.created_at)
      from public.sources src
      where src.project_id = rp.id
    ), '[]'::jsonb),
    'tool_evaluations', coalesce((
      select jsonb_agg(
        to_jsonb(s) || jsonb_build_object(
          'checks', coalesce((
            select jsonb_agg(to_jsonb(tc) order by tc.created_at)
            from public.tool_checks tc
            where tc.evaluation_id = s.evaluation_id
          ), '[]'::jsonb)
        )
        order by s.evaluated_on nulls last
      )
      from public.v_tool_evaluation_summary s
      where s.project_id = rp.id
    ), '[]'::jsonb),
    'tool_inventory', case when rp.module = 'tools' then coalesce((
      select jsonb_agg(to_jsonb(i) order by i.tool_name)
      from public.v_tool_inventory i
    ), '[]'::jsonb) else '[]'::jsonb end
  ) as context
from public.research_projects rp;

-- create or replace keeps the existing grants; stated again so this file stands on its own.
revoke all on table public.v_price_history, public.v_product_unit_cost, public.v_experiment_summary,
  public.v_research_context from anon, authenticated;
grant select on table public.v_price_history, public.v_product_unit_cost, public.v_experiment_summary,
  public.v_research_context to authenticated;
