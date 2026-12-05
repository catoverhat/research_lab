-- Three evaluations of 2026-12-05 in project HER-1, after adopting Playwright Test:
-- Playwright CLI (adopted on trial, decided by the user), Playwright MCP and the experimental local stack
-- of the Supabase CLI (both recommended against; the decision is the user's and stays pending).
-- Run with research/run-as-owner.mjs (see its header). owner_id comes from auth.uid().
-- Each statement checks how many rows it wrote; any mismatch aborts all.

insert into public.tools (name, kind, repo_url, license, maintainer, notes) values
  ('microsoft/playwright-cli', 'cli', 'https://github.com/microsoft/playwright-cli', 'Apache-2.0', 'Microsoft',
   'Comandos para que un agente de código maneje un navegador (open, snapshot, click, find) y su skill para Claude Code. Viene dentro de Playwright desde la 1.59 (npx playwright cli) y como paquete aparte (@playwright/cli).'),
  ('microsoft/playwright-mcp', 'mcp_server', 'https://github.com/microsoft/playwright-mcp', 'Apache-2.0', 'Microsoft',
   'Servidor MCP con herramientas de navegador basadas en instantáneas de accesibilidad.'),
  ('supabase/cli', 'cli', 'https://github.com/supabase/cli', 'MIT', 'Supabase',
   'El CLI de Supabase: stack local, migraciones, tipos y despliegue a hosted. Lo usa research_lab desde el inicio.');
get diagnostics n = row_count; if n <> 3 then raise exception 'tools: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, conditions, limitations, decision, decided_on, notes
) values
(
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'microsoft/playwright-cli'),
  (select id from public.workspaces where name = 'research_lab'),
  '¿Sirve para que el agente mire y maneje la app mientras trabaja, en vez de escribir scripts sueltos, gastando menos contexto?',
  'completed', '1.65.2', '2026-12-05',
  'adopt_with_conditions',
  'La que trae Playwright 1.65.2 (npx playwright cli), no el paquete @playwright/cli, que depende de una alfa. Perfil en memoria y Edge (.playwright/cli.config.json), sin --persistent. Nunca contra producción ni con cuentas reales. Las salidas van a .playwright-cli/, ignorada en git. En prueba: se quita si no ahorra frente a los scripts sueltos.',
  'Probada una vez, contra pnpm dev: login con Turnstile de prueba, navegación y find. No se midió en una sesión de trabajo real cuánto contexto ahorra.',
  'adopt_with_conditions', '2026-12-05',
  'Confirmado por el usuario: probarla en research_lab con estas condiciones. Fuera de research_lab sirve en shots-bar (web); en calfit (Expo) no maneja las pantallas nativas.'
),
(
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'microsoft/playwright-mcp'),
  null,
  '¿Sirve para que Claude Code maneje el navegador?',
  'completed', '0.0.86', '2026-12-05',
  'reject',
  'Volver a mirarlo solo para bucles de agente que necesiten estado persistente, que es para lo que Playwright lo recomienda.',
  'No se instaló ni se ejecutó: se leyeron el paquete descargado con npm pack, su README y la documentación.',
  null, null,
  'Pendiente: la decisión del usuario.'
),
(
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'supabase/cli'),
  (select id from public.workspaces where name = 'research_lab'),
  '¿Conviene el stack local nuevo ([experimental] stack) para research_lab?',
  'completed', '3.5.0', '2026-12-05',
  'reject',
  'Volver a mirarlo cuando deje de ser experimental, o si hace falta más de una base local a la vez (varios repos, o carpetas de trabajo de agentes con su propia base).',
  'No se activó: se leyó la documentación. Lo que se buscaba (menos RAM) se consiguió sin él: supabase start con -x repetido por servicio, de 1.654 a 580 MiB recién arrancado, y db reset respeta la exclusión (observado el 05/12/2026).',
  null, null,
  'Pendiente: la decisión del usuario.'
);
get diagnostics n = row_count; if n <> 3 then raise exception 'evaluations: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence, related_tool_id)
select
  (select e.id from public.tool_evaluations e join public.tools t on t.id = e.tool_id
   where t.name = v.tool and e.revision = v.revision),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence,
  (select id from public.tools where name = v.related)
from (values
  -- Playwright CLI
  ('microsoft/playwright-cli', '1.65.2', 'license', 'favorable', 'read',
   'Apache-2.0, dentro de playwright-core.',
   'playwright-core 1.65.2 package.json (license)', null),
  ('microsoft/playwright-cli', '1.65.2', 'maintenance', 'favorable', 'read',
   'La incluida sigue la versión estable de Playwright, fijada por el lockfile. El paquete aparte @playwright/cli 0.1.25 depende de playwright 1.66.0-alpha-2026-11-18: por eso no se usa.',
   'npx playwright cli --help (skill en playwright-core 1.65.2); npm view @playwright/cli@0.1.25 dependencies', null),
  ('microsoft/playwright-cli', '1.65.2', 'footprint', 'favorable', 'observed',
   'Ninguna dependencia nueva. La skill (15,7 KB y 10 referencias que se leen al pedirlas) va en .claude/skills/playwright-cli. Con Edge configurado no descarga nada; sin configuración, descarga ffmpeg y usa Chrome.',
   'playwright-core 1.65.2 lib/coreBundle.js:77321-77345 (ensureConfiguredBrowserInstalled, findOrInstallDefaultBrowser)', null),
  ('microsoft/playwright-cli', '1.65.2', 'security', 'favorable', 'read',
   'install solo crea .playwright/, añade .playwright-cli/ al .gitignore («may contain credentials») y copia la skill. La skill da permiso solo a sus comandos; eval y run-code ejecutan código en la página que se prueba.',
   'playwright-core 1.65.2 lib/coreBundle.js:77284-77320 (initWorkspace, patchGitIgnore); .claude/skills/playwright-cli/SKILL.md (allowed-tools)', null),
  ('microsoft/playwright-cli', '1.65.2', 'privacy', 'favorable', 'read',
   'Sin telemetría ni consulta de versiones en la incluida (el paquete aparte pregunta a npm una vez al día). El perfil va en memoria.',
   'playwright-core 1.65.2 lib/tools/cli-client (sin npm view ni fetch); @playwright/cli 0.1.25 playwright-cli.js:85-90; .playwright/cli.config.json (isolated)', null),
  ('microsoft/playwright-cli', '1.65.2', 'cost', 'favorable', 'observed',
   'Gratis. La instantánea del login ocupa 871 bytes (unos 220 tokens), frente a unos 1.500 de una captura; la de productos (12 KB) se queda en un archivo y find devuelve solo lo que coincide.',
   'prueba del 05/12/2026 contra pnpm dev (.playwright-cli/page-*.yml)', null),
  ('microsoft/playwright-cli', '1.65.2', 'overlap', 'favorable', 'observed',
   'Sustituye a los scripts sueltos que el agente escribía para mirar la app (hidratación, accesibilidad, capturas). La e2e sigue para lo que se repite. Hace lo mismo que Playwright MCP, con menos contexto.',
   'scratchpad de la sesión del 05/12/2026 (hydration_check.mjs, a11y_forms.mjs, variant_shot.mjs)', 'microsoft/playwright-mcp'),
  ('microsoft/playwright-cli', '1.65.2', 'fit', 'favorable', 'observed',
   'Funcionó contra la app en local: login con la clave de prueba de Turnstile, navegación y búsqueda en la lista de productos, con Edge.',
   'prueba del 05/12/2026 (research_lab)', null),
  -- Playwright MCP
  ('microsoft/playwright-mcp', '0.0.86', 'license', 'favorable', 'read',
   'Apache-2.0.',
   'package/LICENSE y package/package.json de @playwright/mcp 0.0.86', null),
  ('microsoft/playwright-mcp', '0.0.86', 'maintenance', 'unfavorable', 'read',
   'Anterior a 1.0 y depende de una alfa de Playwright (1.66.0-alpha-2026-11-18).',
   'npm view @playwright/mcp@0.0.86 version dependencies', null),
  ('microsoft/playwright-mcp', '0.0.86', 'footprint', 'favorable', 'read',
   '97 KB más su propia copia de Playwright, sin scripts de instalación.',
   'npm view @playwright/mcp@0.0.86 dist.unpackedSize; package/package.json (scripts, sin install ni postinstall)', null),
  ('microsoft/playwright-mcp', '0.0.86', 'security', 'unfavorable', 'read',
   'No es una barrera de seguridad: browser_run_code_unsafe equivale a ejecutar código, todos los orígenes están permitidos por defecto y, según la documentación, el perfil persiste en disco por defecto (el README dice lo contrario).',
   'https://github.com/microsoft/playwright-mcp (README: --allowed-origins, browser_run_code_unsafe); https://playwright.dev/docs/getting-started-mcp', null),
  ('microsoft/playwright-mcp', '0.0.86', 'privacy', 'favorable', 'read',
   'Su código no contiene telemetría ni direcciones externas. No se revisó la alfa de Playwright de la que depende.',
   'package/*.js de @playwright/mcp 0.0.86 (sin telemetry ni https://)', null),
  ('microsoft/playwright-mcp', '0.0.86', 'cost', 'unfavorable', 'claimed',
   'Gratis, pero carga las definiciones de sus herramientas en cada sesión y devuelve las instantáneas dentro del contexto.',
   'https://playwright.dev/docs/getting-started-cli («CLI commands avoid loading large tool schemas and verbose accessibility trees into the model context»)', null),
  ('microsoft/playwright-mcp', '0.0.86', 'overlap', 'unfavorable', 'observed',
   'Hace lo mismo que playwright-cli, ya adoptada en prueba.',
   'npx playwright cli --help (research_lab)', 'microsoft/playwright-cli'),
  ('microsoft/playwright-mcp', '0.0.86', 'fit', 'unfavorable', 'read',
   'Su propio README remite a los agentes de código a la CLI con skills.',
   'https://github.com/microsoft/playwright-mcp (README: «If you are using a coding agent, you might benefit from using the CLI+SKILLS instead»)', null),
  -- Supabase CLI, experimental local stack
  ('supabase/cli', '3.5.0', 'license', 'favorable', 'read',
   'MIT.',
   'node_modules/supabase/package.json (license) 3.5.0', null),
  ('supabase/cli', '3.5.0', 'maintenance', 'unfavorable', 'read',
   'El CLI se publica a menudo, pero los comandos stack son experimentales: sus opciones y su salida pueden cambiar, y la promesa de compatibilidad no los cubre.',
   'https://supabase.com/docs/guides/local-development/running-multiple-local-projects', null),
  ('supabase/cli', '3.5.0', 'footprint', 'favorable', 'claimed',
   'Postgres arranca al momento y el resto de servicios al recibir su primera petición. En Windows sigue necesitando Docker.',
   'https://supabase.com/docs/guides/local-development/docker-and-native-runtimes', null),
  ('supabase/cli', '3.5.0', 'security', 'favorable', 'inferred',
   'Solo local, sobre el mismo Docker: no expone nada nuevo.',
   null, null),
  ('supabase/cli', '3.5.0', 'privacy', 'favorable', 'inferred',
   'Solo local: los datos no salen del equipo, igual que hoy.',
   null, null),
  ('supabase/cli', '3.5.0', 'cost', 'unfavorable', 'read',
   'Cambiar obliga a reimportar los datos y recrear el usuario (no copia la base), y cada rama de git tiene su propia base, vacía al empezar.',
   'https://supabase.com/docs/guides/local-development/running-multiple-local-projects (Limitations; «doesn''t copy the database»)', null),
  ('supabase/cli', '3.5.0', 'overlap', 'unfavorable', 'observed',
   'El ahorro de RAM se consigue con el start clásico: -x repetido por servicio deja 7 contenedores y 580 MiB en vez de 12 y 1.654 MiB, y db reset respeta la exclusión.',
   'docker stats y supabase status del 05/12/2026; package.json (supabase:start) (research_lab)', null),
  ('supabase/cli', '3.5.0', 'fit', 'unfavorable', 'read',
   'Sin runtime nativo en Windows; puertos variables (20000-32767) frente a las URL fijas de .env.local y la documentación; sin la opción -o, que usa la e2e de account.',
   'https://supabase.com/docs/guides/local-development/docker-and-native-runtimes; e2e/account.spec.ts:12 (research_lab)', null)
) as v(tool, revision, criterion, result, basis, statement, evidence, related);
get diagnostics n = row_count; if n <> 24 then raise exception 'checks: % rows', n; end if;

insert into public.tool_adoptions (tool_id, workspace_id, extent, version, adopted_on, notes) values (
  (select id from public.tools where name = 'microsoft/playwright-cli'),
  (select id from public.workspaces where name = 'research_lab'),
  'full', '1.65.2', '2026-12-05',
  'En prueba. La de Playwright 1.65.2 (npx playwright cli) con su skill en .claude/skills/playwright-cli y Edge en .playwright/cli.config.json. Las condiciones están en CLAUDE.md, «Frontend».'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'adoption: % rows', n; end if;

-- Final check
if (select array_agg(tool_name || ':' || array_to_string(array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check], ',') order by tool_name)
    from public.v_tool_evaluation_summary
    where tool_name in ('microsoft/playwright-cli', 'microsoft/playwright-mcp', 'supabase/cli'))
   is distinct from array['microsoft/playwright-cli:8,8,0,0,0,0', 'microsoft/playwright-mcp:8,3,5,0,0,0', 'supabase/cli:8,4,4,0,0,0'] then
  raise exception 'summary does not match';
end if;
if (select count(*) from public.v_tool_inventory where tool_name = 'microsoft/playwright-cli') <> 1 then
  raise exception 'inventory does not have the adoption';
end if;
