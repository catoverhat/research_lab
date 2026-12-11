-- Rules of the tools catalog (docs/design/tools-project-plan.md, D2, D8, D10, D11). Tests:
-- supabase/tests/tools_module.sql.

-- An adoption always comes from an evaluation of its own tool, and that evaluation cannot be deleted
-- while it backs the adoption (no set null).
alter table public.tool_adoptions
  alter column evaluation_id set not null,
  drop constraint tool_adoptions_evaluation_id_fkey,
  add constraint tool_adoptions_evaluation_id_fkey foreign key (evaluation_id) references public.tool_evaluations (id);

create function public.require_adoption_evaluation_of_same_tool()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- A null evaluation is left to the not null constraint.
  if new.evaluation_id is not null and not exists (
    select 1 from public.tool_evaluations e
    where e.id = new.evaluation_id and e.tool_id = new.tool_id
  ) then
    raise exception 'la evaluación de una adopción debe ser de la misma herramienta'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

revoke execute on function public.require_adoption_evaluation_of_same_tool() from public, anon, authenticated, service_role;

create trigger require_adoption_evaluation_of_same_tool
before insert or update of tool_id, evaluation_id on public.tool_adoptions
for each row execute function public.require_adoption_evaluation_of_same_tool();

-- A finding of a tools project hangs from an evaluation, which cannot be deleted while it has findings.
alter table public.findings
  drop constraint findings_tool_evaluation_id_fkey,
  add constraint findings_tool_evaluation_id_fkey foreign key (tool_evaluation_id) references public.tool_evaluations (id);

create function public.require_finding_evaluation_in_tools_project()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.tool_evaluation_id is null and exists (
    select 1 from public.research_projects p
    where p.id = new.project_id and p.module = 'tools'
  ) then
    raise exception 'un hallazgo de un proyecto de herramientas necesita su evaluación'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

revoke execute on function public.require_finding_evaluation_in_tools_project() from public, anon, authenticated, service_role;

create trigger require_finding_evaluation_in_tools_project
before insert or update of project_id, tool_evaluation_id on public.findings
for each row execute function public.require_finding_evaluation_in_tools_project();

-- A tools project evaluates tools: it has no hypotheses.
create function public.forbid_hypotheses_in_tools_project()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.research_projects p
    where p.id = new.project_id and p.module = 'tools'
  ) then
    raise exception 'un proyecto de herramientas no tiene hipótesis'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

revoke execute on function public.forbid_hypotheses_in_tools_project() from public, anon, authenticated, service_role;

create trigger forbid_hypotheses_in_tools_project
before insert or update of project_id on public.hypotheses
for each row execute function public.forbid_hypotheses_in_tools_project();

-- Latest published version of a tool and the day it was checked. `tools` grants update on the whole
-- table, so the new columns need no grant of their own.
alter table public.tools
  add column latest_version text,
  add column latest_checked_on date,
  add constraint tools_latest_version_checked check ((latest_version is null) = (latest_checked_on is null));
