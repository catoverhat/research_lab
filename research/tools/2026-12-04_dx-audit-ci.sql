-- DX audit of research_lab against create-next-app 16.5.0 (2026-12-04), in project HER-1: two findings,
-- the evaluations of pnpm/setup (the CI's setup action) and knip, and the adoptions the user approved
-- (pnpm/setup, knip and Dependabot; Dependabot adopted directly, like Biome).
-- Run with research/run-as-owner.mjs (see its header). owner_id comes from auth.uid().
-- Each statement checks how many rows it wrote; any mismatch aborts all.

insert into public.findings (project_id, statement, evidence_level)
select (select id from public.research_projects where key = 'HER-1' and module = 'tools'), v.statement, 'confirmed'
from (values
  ('create-next-app 16.5.0 crea por defecto un proyecto con cacheComponents y partialPrefetching (Next dice que serán obligatorios en la próxima versión mayor), Tailwind como cargador de Turbopack (@tailwindcss/turbopack, sin postcss.config.mjs), ESLint y un AGENTS.md. research_lab tomó el cargador de Tailwind (el CSS compilado es idéntico byte a byte) y añadió typedRoutes, noUncheckedIndexedAccess, knip, Dependabot y una CI. Descartó ESLint (no admite TypeScript 7), AGENTS.md (las reglas viven en CLAUDE.md; Next 16.5 necesita también experimental.agentUpgrade: false), server-only (importar next/headers ya lo impide en el cliente), hooks de pre-commit y commitlint. cacheComponents queda pendiente antes de Next 17: cada página lee las cookies con requireUser() y pediría <Suspense>.'),
  ('Dependabot admite pnpm 12 para las actualizaciones de versión, pero no lee las dependencias de un pnpm-lock.yaml con dos documentos YAML, el formato de pnpm 12 cuando la versión de pnpm está fijada (como en research_lab): para ellas no hay alertas ni actualizaciones de seguridad. research_lab lo cubre con pnpm audit --audit-level high en la CI.')
) as v(statement);
get diagnostics n = row_count; if n <> 2 then raise exception 'findings: % rows', n; end if;

insert into public.tools (name, kind, repo_url, license, maintainer, notes) values
  ('pnpm/setup', 'github_action', 'https://github.com/pnpm/setup', 'MIT', 'pnpm',
   'Acción de GitHub que instala pnpm (v11 o superior, binario propio) y un runtime (Node, Bun o Deno), y ejecuta pnpm install. Sustituye a pnpm/action-setup más actions/setup-node.'),
  ('webpro-nl/knip', 'cli', 'https://github.com/webpro-nl/knip', 'ISC', 'webpro (Lars Kappert)',
   'Encuentra archivos, exportaciones y dependencias sin uso en proyectos JavaScript y TypeScript, con plugins para Next, node --test y otros.'),
  ('dependabot', 'service', 'https://github.com/dependabot/dependabot-core', null, 'GitHub',
   'Servicio de GitHub que abre PR con versiones nuevas de las dependencias y de las acciones, y da alertas de seguridad.');
get diagnostics n = row_count; if n <> 3 then raise exception 'tools: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, conditions, limitations, decision, decided_on, notes
)
select (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
       (select id from public.tools where name = v.tool),
       (select id from public.workspaces where name = 'research_lab'),
       v.question, 'completed', v.revision, '2026-12-04',
       'adopt_with_conditions', v.conditions, v.limitations, 'adopt_with_conditions', '2026-12-04', v.notes
from (values
  ('pnpm/setup', '731dfb6463bbd11c11fd0ee11fe00ed0e36d48a1',
   '¿Sirve para instalar pnpm y Node en la CI de research_lab?',
   'Fijada por SHA (v3.2.0), que Dependabot actualiza; con permissions: contents: read y sin secretos; runtime: node@24 explícito, porque no lee engines.node; require-lockfile: true.',
   'No se leyó su código (dist/index.js): se leyeron README, action.yml y LICENSE. No se ha visto correr en GitHub; los pasos de la CI sí se ejecutaron en un clon limpio.',
   'Confirmado por el usuario al aprobar la CI (.github/workflows/ci.yml, jobs app y db).'),
  ('webpro-nl/knip', '6.51.0',
   '¿Detecta código y dependencias sin uso en research_lab, que usa TypeScript 7?',
   'Con knip.jsonc: research/**/*.mjs como entradas, los tipos generados ignorados e ignoreExportsUsedInFile. Lo que encuentre se borra, no se ignora. Corre en pnpm knip y en la CI.',
   'No se leyó su código. En la auditoría se ejecutó la 6.51.1; pnpm instaló la 6.51.0 porque la 6.51.1 no cumplía minimumReleaseAge.',
   'Confirmado por el usuario. Primer hallazgo: el tipo EvaluationReport sin uso (src/modules/tools/evaluation/data.ts), borrado.')
) as v(tool, revision, question, conditions, limitations, notes);
get diagnostics n = row_count; if n <> 2 then raise exception 'evaluations: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select (select e.id from public.tool_evaluations e join public.tools t on t.id = e.tool_id
        where t.name = v.tool and e.revision = v.revision),
       v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('pnpm/setup', '731dfb6463bbd11c11fd0ee11fe00ed0e36d48a1', 'license', 'favorable', 'read',
   'MIT.', 'LICENSE:1 (731dfb6)'),
  ('pnpm/setup', '731dfb6463bbd11c11fd0ee11fe00ed0e36d48a1', 'maintenance', 'favorable', 'read',
   'De la organización pnpm; v3.2.0. El README de pnpm/action-setup la recomienda para pnpm 11 o superior.',
   'pnpm/action-setup README.md:18-44 (v6.1.1)'),
  ('pnpm/setup', '731dfb6463bbd11c11fd0ee11fe00ed0e36d48a1', 'footprint', 'favorable', 'read',
   'Un solo paso de la CI en lugar de dos acciones; corre en node24 y no añade nada al repo.',
   'action.yml (runs: using node24) (731dfb6)'),
  ('pnpm/setup', '731dfb6463bbd11c11fd0ee11fe00ed0e36d48a1', 'security', 'favorable', 'observed',
   'En la CI va fijada por SHA, con un token de solo lectura y sin secretos. Su README dice que verifica la firma y el checksum de pnpm en npm (no comprobado en su código).',
   '.github/workflows/ci.yml (permissions, uses @SHA)'),
  ('pnpm/setup', '731dfb6463bbd11c11fd0ee11fe00ed0e36d48a1', 'privacy', 'favorable', 'inferred',
   'Solo descarga pnpm y Node; la CI no maneja datos de usuarios.', null),
  ('pnpm/setup', '731dfb6463bbd11c11fd0ee11fe00ed0e36d48a1', 'cost', 'favorable', 'read',
   'Gratis. Los minutos de Actions del plan Free (12 USD al mes, unos 2.000 minutos de Linux) bastan para los dos jobs.',
   'docs.github.com/en/billing/concepts/product-billing/github-actions («Included compute usage»)'),
  ('pnpm/setup', '731dfb6463bbd11c11fd0ee11fe00ed0e36d48a1', 'overlap', 'favorable', 'observed',
   'research_lab no tenía CI; solo el workflow de anti-pausa, que no instala nada.',
   '.github/workflows/supabase-keepalive.yml'),
  ('pnpm/setup', '731dfb6463bbd11c11fd0ee11fe00ed0e36d48a1', 'fit', 'favorable', 'read',
   'Toma la versión de pnpm de packageManager (pnpm@12.26.0) y ejecuta pnpm install --frozen-lockfile con require-lockfile; Node se pide con runtime.',
   'action.yml (inputs version, runtime, cache, require-lockfile) (731dfb6)'),
  ('webpro-nl/knip', '6.51.0', 'license', 'favorable', 'read',
   'ISC.', 'pnpm view knip license'),
  ('webpro-nl/knip', '6.51.0', 'maintenance', 'favorable', 'read',
   'Publica a menudo: la 6.51.1 salió el 2026-12-04.', 'pnpm view knip time'),
  ('webpro-nl/knip', '6.51.0', 'footprint', 'unfavorable', 'observed',
   'Una dependencia de desarrollo con unos 23 paquetes (575 líneas más en el lockfile). No llega al build de la app.',
   'pnpm add -D -E knip; git diff --stat pnpm-lock.yaml'),
  ('webpro-nl/knip', '6.51.0', 'security', 'favorable', 'observed',
   'Solo en desarrollo y en la CI, sobre el código del repo. pnpm aplicó sus políticas de cadena de suministro y eligió la 6.51.0 por minimumReleaseAge.',
   'pnpm add -D -E knip («Lockfile passes supply-chain policies»)'),
  ('webpro-nl/knip', '6.51.0', 'privacy', 'favorable', 'inferred',
   'Lee el repo en local; no maneja datos de la app.', null),
  ('webpro-nl/knip', '6.51.0', 'cost', 'favorable', 'observed',
   'Gratis; tarda unos segundos.', 'pnpm knip'),
  ('webpro-nl/knip', '6.51.0', 'overlap', 'favorable', 'observed',
   'Biome solo ve lo que no se usa dentro de un archivo; knip ve archivos, exportaciones y dependencias sin uso en todo el repo. Biome no encontraba nada y knip encontró el tipo EvaluationReport.',
   'pnpm lint; pnpm knip; src/modules/tools/evaluation/data.ts:70 (borrado)'),
  ('webpro-nl/knip', '6.51.0', 'fit', 'favorable', 'observed',
   'Funciona con TypeScript 7 y detecta los plugins de Next y de node --test sin configuración. Con un archivo huérfano y una exportación sin uso de prueba, falla y los nombra.',
   'pnpm knip con dos sondas en src/shared (2026-12-04); knip.jsonc')
) as v(tool, revision, criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 16 then raise exception 'checks: % rows', n; end if;

insert into public.tool_adoptions (tool_id, workspace_id, extent, version, adopted_on, evaluation_id, notes)
select (select id from public.tools where name = v.tool),
       (select id from public.workspaces where name = 'research_lab'),
       'full', v.version, '2026-12-04',
       (select e.id from public.tool_evaluations e join public.tools t on t.id = e.tool_id
        where t.name = v.tool and e.revision = v.version),
       v.notes
from (values
  ('pnpm/setup', '731dfb6463bbd11c11fd0ee11fe00ed0e36d48a1',
   'v3.2.0 en .github/workflows/ci.yml (jobs app y db), con actions/checkout v7.0.1, también fijada por SHA.'),
  ('webpro-nl/knip', '6.51.0',
   'Dependencia de desarrollo fija; pnpm knip con knip.jsonc, en la lista de comprobaciones de CLAUDE.md y en la CI.'),
  ('dependabot', null,
   'Adoptado sin evaluación previa, como Biome. .github/dependabot.yml: npm (pnpm) y github-actions cada semana; menores y parches en un PR, cada mayor aparte; @types/node sin mayores (sigue a Node 24). Sin alertas de seguridad por el lockfile de pnpm 12: las cubre pnpm audit en la CI.')
) as v(tool, version, notes);
get diagnostics n = row_count; if n <> 3 then raise exception 'adoptions: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary where tool_name = 'pnpm/setup') is distinct from array[8, 8, 0, 0, 0, 0]
or (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary where tool_name = 'webpro-nl/knip') is distinct from array[8, 7, 1, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
if (select count(*) from public.v_tool_inventory
    where tool_name in ('pnpm/setup', 'webpro-nl/knip', 'dependabot')) <> 3 then
  raise exception 'inventory does not have the three adoptions';
end if;
