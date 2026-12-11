-- Data for the tools catalog (2026-12-10), decided by the user in docs/design/tools-project-plan.md (D2, D10, D11),
-- before the database starts requiring it (migration tools_catalog_rules):
-- - every adoption is linked to an evaluation of the same tool: 7 to the one evaluation their tool already has (same
--   scope and version), 6 to a new planned evaluation in HER-1 (unclebob/ub-mode, one per scope);
-- - every finding of a tools project is linked to its evaluation: Dependabot and pnpm 12 to Dependabot's, ESLint and
--   TypeScript 7 to Biome's (it replaced ESLint), create-next-app 16.5 to a new planned evaluation of Next.js;
-- - the SC 2.5.3 finding is not about a tool: it becomes a statement of CON-1, question 12, and leaves HER-1;
-- - no tools project has hypotheses (checked, nothing to change).
-- Planned evaluations carry a neutral question; the user can refine it before evaluating.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

-- 1. Adoptions whose tool already has its evaluation in the same scope.
update public.tool_adoptions a
set evaluation_id = e.id
from public.tools t, public.tool_evaluations e
where t.id = a.tool_id
  and e.tool_id = a.tool_id
  and e.workspace_id is not distinct from a.workspace_id
  and a.evaluation_id is null
  and t.name in ('cathrynlavery/diagram-design', 'dcastil/tailwind-merge', 'dequelabs/axe-core',
                 'microsoft/playwright', 'microsoft/playwright-cli', 'mui/base-ui',
                 'WebDevSimplified/parity-deals-clone');
get diagnostics n = row_count; if n <> 7 then raise exception 'linked adoptions: % rows', n; end if;

-- 2. Tools in use without any evaluation: one planned evaluation per adoption (tool and scope).
insert into public.tool_evaluations (project_id, tool_id, workspace_id, question, status, notes)
select
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  a.tool_id, a.workspace_id,
  case when a.workspace_id is null then '¿Se mantiene como herramienta global?'
       else '¿Se mantiene en ' || w.name || '?' end,
  'planned',
  'Creada el 10/12/2026: la herramienta estaba en uso sin ninguna evaluación y así entra en el catálogo (D10 de docs/design/tools-project-plan.md).'
from public.tool_adoptions a
join public.tools t on t.id = a.tool_id
left join public.workspaces w on w.id = a.workspace_id
where a.evaluation_id is null
  and t.name in ('biomejs/biome', 'dependabot', 'security-review', 'unclebob/ub-mode', 'vercel-labs/agent-skills')
  and not exists (select 1 from public.tool_evaluations e where e.tool_id = a.tool_id);
get diagnostics n = row_count; if n <> 6 then raise exception 'planned evaluations: % rows', n; end if;

update public.tool_adoptions a
set evaluation_id = e.id
from public.tool_evaluations e
where e.tool_id = a.tool_id
  and e.workspace_id is not distinct from a.workspace_id
  and e.status = 'planned'
  and a.evaluation_id is null;
get diagnostics n = row_count; if n <> 6 then raise exception 'adoptions to planned: % rows', n; end if;

-- 3. Next.js, for the create-next-app finding.
insert into public.tools (name, kind, repo_url, notes) values (
  'vercel/next.js', 'library', 'https://github.com/vercel/next.js',
  'Framework de la app de research_lab.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (project_id, tool_id, workspace_id, question, status, notes) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'vercel/next.js'),
  (select id from public.workspaces where name = 'research_lab'),
  '¿Qué adopta research_lab de lo que crea por defecto create-next-app 16.5?',
  'planned',
  'Creada el 10/12/2026 para el hallazgo de create-next-app 16.5.0, que estaba suelto en el proyecto (D2 de docs/design/tools-project-plan.md).'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'next.js evaluation: % rows', n; end if;

-- 4. The loose findings, each to its evaluation.
update public.findings f
set tool_evaluation_id = e.id
from (values
  ('Dependabot admite pnpm 12%', 'dependabot'),
  ('ESLint no puede analizar un proyecto con TypeScript 7%', 'biomejs/biome'),
  ('create-next-app 16.5.0 crea por defecto%', 'vercel/next.js')
) as v(statement_start, tool_name)
join public.tools t on t.name = v.tool_name
join public.tool_evaluations e on e.tool_id = t.id and e.status = 'planned'
  and e.workspace_id = (select id from public.workspaces where name = 'research_lab')
where f.statement like v.statement_start
  and f.tool_evaluation_id is null
  and f.project_id = (select id from public.research_projects where key = 'HER-1' and module = 'tools');
get diagnostics n = row_count; if n <> 3 then raise exception 'linked findings: % rows', n; end if;

-- 5. SC 2.5.3: from a finding of HER-1 to a statement of CON-1, question 12, with the same text.
insert into public.knowledge_statements (question_id, position, statement, basis, source_title, source_date, evidence, noted_on)
select q.id,
  (select coalesce(max(s.position), 0) + 1 from public.knowledge_statements s where s.question_id = q.id),
  f.statement, 'read', 'Skills de accesibilidad para agentes, revisadas el 04/12/2026', '04/12/2026',
  'research/tools/2026-12-04_wcag-label-in-name.sql (antes, un hallazgo preliminar de HER-1)', '2026-12-04'
from public.findings f
join public.knowledge_questions q on q.position = 12
  and q.project_id = (select id from public.research_projects where key = 'CON-1')
where f.statement like 'No existe una skill dedicada al SC 2.5.3%'
  and f.project_id = (select id from public.research_projects where key = 'HER-1' and module = 'tools');
get diagnostics n = row_count; if n <> 1 then raise exception 'statement: % rows', n; end if;

delete from public.findings
where statement like 'No existe una skill dedicada al SC 2.5.3%'
  and project_id = (select id from public.research_projects where key = 'HER-1' and module = 'tools');
get diagnostics n = row_count; if n <> 1 then raise exception 'moved finding: % rows', n; end if;

-- Final check: what the new rules will require.
if exists (select 1 from public.tool_adoptions where evaluation_id is null) then
  raise exception 'an adoption is still without its evaluation';
end if;
if exists (select 1 from public.tool_adoptions a join public.tool_evaluations e on e.id = a.evaluation_id
           where e.tool_id <> a.tool_id) then
  raise exception 'an adoption points to an evaluation of another tool';
end if;
if exists (select 1 from public.findings f join public.research_projects p on p.id = f.project_id
           where p.module = 'tools' and f.tool_evaluation_id is null) then
  raise exception 'a finding of a tools project is still without its evaluation';
end if;
if exists (select 1 from public.hypotheses h join public.research_projects p on p.id = h.project_id
           where p.module = 'tools') then
  raise exception 'a tools project has hypotheses';
end if;
