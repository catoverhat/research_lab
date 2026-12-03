-- Module "Herramientas": evaluate tools and dependencies (repos, packages, skills, MCP servers...)
-- against what the owner already uses. Same pattern as food: tool ~ product, evaluation ~ experiment
-- (pinned to a revision; completed is history), check ~ sensory note (one row per fact).
-- Tests: supabase/tests/tools_module.sql.

-- The 8 criteria live only here: tool_checks and v_tool_evaluation_summary (enum_range) read the same
-- list. It grows with `alter type ... add value`.
create type public.tool_criterion as enum
  ('license', 'maintenance', 'footprint', 'security', 'privacy', 'cost', 'overlap', 'fit');

alter table public.research_projects
  add column module text not null default 'food' check (module in ('food', 'tools'));

-- The owner's repos. An evaluation or adoption without a workspace is global (~/.claude, whole environment).
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  repo_url text check (repo_url ~ '^https?://'),
  stack text,
  notes text,
  created_at timestamptz not null default now(),
  unique (owner_id, name)
);

create table public.tools (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('library', 'cli', 'app', 'service', 'skill', 'plugin',
                                     'agent', 'mcp_server', 'github_action', 'other')),
  repo_url text check (repo_url ~ '^https?://'),
  license text,
  maintainer text,
  notes text,
  created_at timestamptz not null default now(),
  unique (owner_id, name)
);

-- No cascade from project, tool or workspace: history is not deleted by accident.
create table public.tool_evaluations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null references public.research_projects (id),
  tool_id uuid not null references public.tools (id),
  workspace_id uuid references public.workspaces (id),
  question text not null,
  status text not null default 'planned' check (status in ('planned', 'completed', 'cancelled')),
  revision text,
  evaluated_on date,
  recommendation text check (recommendation in ('adopt', 'adopt_with_conditions', 'partial', 'reject')),
  conditions text,
  limitations text,
  decision text check (decision in ('adopt', 'adopt_with_conditions', 'partial', 'reject')),
  decided_on date,
  baseline_evaluation_id uuid references public.tool_evaluations (id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  check (status <> 'completed' or (revision is not null and evaluated_on is not null and recommendation is not null)),
  check (recommendation is null or status = 'completed'),
  check (decision is null or status = 'completed'),
  check ((decision is null) = (decided_on is null)),
  check (baseline_evaluation_id <> id)
);

create table public.tool_checks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  evaluation_id uuid not null references public.tool_evaluations (id) on delete cascade,
  criterion public.tool_criterion not null,
  result text check (result in ('favorable', 'unfavorable', 'blocking')),
  statement text not null,
  basis text not null check (basis in ('observed', 'read', 'inferred', 'claimed')),
  evidence text,
  related_tool_id uuid references public.tools (id),
  created_at timestamptz not null default now(),
  check (related_tool_id is null or criterion = 'overlap'),
  check (basis not in ('observed', 'read') or evidence is not null)
);

-- What the owner uses and where: only what was evaluated or serves to compare, not a copy of package.json.
create table public.tool_adoptions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tool_id uuid not null references public.tools (id),
  workspace_id uuid references public.workspaces (id),
  extent text not null default 'full' check (extent in ('full', 'partial')),
  version text,
  adopted_on date,
  removed_on date,
  evaluation_id uuid references public.tool_evaluations (id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  check (removed_on is null or adopted_on is null or removed_on >= adopted_on)
);

-- One active adoption per tool and scope (global included).
create unique index tool_adoptions_one_active on public.tool_adoptions (tool_id, workspace_id)
  nulls not distinct where removed_on is null;

alter table public.findings
  add column tool_evaluation_id uuid references public.tool_evaluations (id) on delete set null;

-- FK indexes (the partial unique index does not serve the tool_id FK).
create index on public.tool_evaluations (project_id);
create index on public.tool_evaluations (tool_id);
create index on public.tool_evaluations (workspace_id);
create index on public.tool_evaluations (baseline_evaluation_id);
create index on public.tool_checks (evaluation_id);
create index on public.tool_checks (related_tool_id);
create index on public.tool_adoptions (tool_id);
create index on public.tool_adoptions (workspace_id);
create index on public.tool_adoptions (evaluation_id);
create index on public.findings (tool_evaluation_id);

do $$
declare
  t text;
begin
  foreach t in array array['workspaces', 'tools', 'tool_evaluations', 'tool_checks', 'tool_adoptions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on table public.%I to authenticated', t);
    execute format('create index on public.%I (owner_id)', t);
    execute format(
      'create policy "Owners read their rows" on public.%I for select to authenticated
         using ((select auth.uid()) = owner_id)', t);
    execute format(
      'create policy "Owners insert their rows" on public.%I for insert to authenticated
         with check ((select auth.uid()) = owner_id)', t);
    execute format(
      'create policy "Owners update their rows" on public.%I for update to authenticated
         using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id)', t);
    execute format(
      'create policy "Owners delete their rows" on public.%I for delete to authenticated
         using ((select auth.uid()) = owner_id)', t);
  end loop;
end
$$;

-- A completed evaluation is pinned to a revision: it never goes back nor moves to another
-- tool, revision or workspace. Evaluating another revision is a new evaluation.
create function public.keep_completed_evaluations_completed()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if old.status = 'completed'
     and (new.status <> old.status
          or new.tool_id <> old.tool_id
          or new.revision is distinct from old.revision
          or new.workspace_id is distinct from old.workspace_id) then
    raise exception 'una evaluación realizada no cambia de estado, herramienta, revisión ni ámbito; para evaluar otra revisión crea otra evaluación'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

revoke execute on function public.keep_completed_evaluations_completed() from public, anon, authenticated, service_role;

create trigger keep_completed_evaluations_completed
before update of status, tool_id, revision, workspace_id on public.tool_evaluations
for each row execute function public.keep_completed_evaluations_completed();

-- Views
create view public.v_tool_evaluation_summary with (security_invoker = true) as
select
  e.id as evaluation_id,
  e.project_id,
  e.tool_id,
  t.name as tool_name,
  t.kind as tool_kind,
  e.workspace_id,
  w.name as workspace_name,
  e.question,
  e.status,
  e.revision,
  e.evaluated_on,
  e.recommendation,
  e.decision,
  e.decided_on,
  e.baseline_evaluation_id,
  count(c.id) as checks,
  count(c.id) filter (where c.result = 'favorable') as favorable,
  count(c.id) filter (where c.result = 'unfavorable') as unfavorable,
  count(c.id) filter (where c.result = 'blocking') as blocking,
  count(c.id) filter (where c.result is null) as undetermined,
  cardinality(enum_range(null::public.tool_criterion)) - count(distinct c.criterion) as criteria_without_check
from public.tool_evaluations e
join public.tools t on t.id = e.tool_id
left join public.workspaces w on w.id = e.workspace_id
left join public.tool_checks c on c.evaluation_id = e.id
group by e.id, t.id, w.id;

create view public.v_tool_inventory with (security_invoker = true) as
select
  a.id as adoption_id,
  a.tool_id,
  t.name as tool_name,
  t.kind as tool_kind,
  a.workspace_id,
  w.name as workspace_name,
  a.extent,
  a.version,
  a.adopted_on,
  a.evaluation_id
from public.tool_adoptions a
join public.tools t on t.id = a.tool_id
left join public.workspaces w on w.id = a.workspace_id
where a.removed_on is null;

revoke all on table public.v_tool_evaluation_summary, public.v_tool_inventory from anon, authenticated;
grant select on table public.v_tool_evaluation_summary, public.v_tool_inventory to authenticated;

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
