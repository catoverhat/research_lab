-- Playwright Test 1.65.2 (2026-12-05), in project HER-1: the e2e moves from puppeteer-core and a
-- hand-made runner (e2e/smoke.mjs) to Playwright Test, split by area. Evaluated, decided by the user and adopted.
-- Run with research/run-as-owner.mjs (see its header). owner_id comes from auth.uid().
-- Each statement checks how many rows it wrote; any mismatch aborts all.

insert into public.tools (name, kind, repo_url, license, maintainer, notes) values (
  'microsoft/playwright', 'library', 'https://github.com/microsoft/playwright', 'Apache-2.0', 'Microsoft',
  'Ejecutor de pruebas de punta a punta (@playwright/test) y librería para manejar Chromium, Edge, Firefox y WebKit. Trae proyectos con dependencias, filtros por archivo, trabajadores en paralelo y el arranque de la app (webServer).'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, conditions, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'microsoft/playwright'),
  (select id from public.workspaces where name = 'research_lab'),
  '¿Sustituye a puppeteer-core y al ejecutor hecho a mano de la e2e, para dividirla por áreas, ejecutar solo la afectada y gastar menos tiempo y máquina?',
  'completed', '1.65.2', '2026-12-05',
  'adopt_with_conditions',
  'Solo @playwright/test, fijado a 1.65.2 como dependencia de desarrollo, con el Edge instalado (channel msedge): sin playwright install ni navegadores descargados. Sin @axe-core/playwright: la e2e sigue inyectando axe.source de axe-core. Sin trazas por defecto (--trace on al depurar). La app de la e2e se compila y arranca en el puerto 3001, aparte de pnpm dev. Las versiones llegan por Dependabot; una que cambie el lanzamiento del navegador o el ejecutor se evalúa otra vez.',
  'Medido en un solo equipo (12 hilos), con el stack local. La CI todavía no ejecuta la e2e. Las capturas de las pantallas de ALI-1 cambian entre ejecuciones, porque food crea un experimento mientras las otras se capturan. Si una prueba agota su tiempo, su limpieza en finally puede no ejecutarse y dejar datos.',
  'adopt_with_conditions', '2026-12-05',
  'Confirmado por el usuario el 05/12/2026: adoptar con las condiciones recomendadas. Valor fuera de research_lab: shots-bar (Next.js 16 y Supabase) puede usar la misma configuración; en calfit (Expo, React Native) no prueba las pantallas nativas, solo una versión web si la hubiera.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'microsoft/playwright') and revision = '1.65.2'),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'Apache-2.0 en los tres paquetes (@playwright/test, playwright y playwright-core). Como dependencia de desarrollo de la e2e, no se distribuye con la app.',
   'package/package.json (license) de @playwright/test, playwright y playwright-core 1.65.2'),
  ('maintenance', 'favorable', 'read',
   'De Microsoft. Seis versiones menores entre mayo y noviembre de 2026 (de la 1.60.0, el 11/05, a la 1.65.0, el 05/11), más parches; la última, 1.65.2, del 01/12/2026.',
   'npm view @playwright/test time maintainers'),
  ('footprint', 'favorable', 'read',
   'Tres paquetes sin más dependencias (28 KB, 5 MB y 14 MB sin comprimir). No descarga navegadores al instalarse: usa el Edge del sistema. Sustituye a puppeteer-core y sus dependencias.',
   'npm view (dependencies, dist.unpackedSize, scripts) de los tres paquetes; pnpm-lock.yaml'),
  ('security', 'favorable', 'read',
   'Ningún script de instalación (sin install ni postinstall). Solo se ejecuta en la e2e local.',
   'package/package.json (scripts) de los tres paquetes 1.65.2'),
  ('privacy', 'favorable', 'read',
   'Sin telemetría. Las únicas direcciones externas del núcleo son las de descarga de navegadores (playwright install, que no se usa); «telemetry» solo aparece como preferencia de Firefox.',
   'playwright-core 1.65.2 package/lib/coreBundle.js:34357, 34504-34508 (descargas) y 45523 (preferencia de Firefox)'),
  ('cost', 'favorable', 'observed',
   'Gratis. La e2e completa pasó de unos 95 s en serie, sin contar la compilación, a 55,6 s con la compilación incluida y los archivos en paralelo. Un archivo solo tarda de 17 a 40 s.',
   'pnpm test:e2e del 05/12/2026: 20 pruebas en 55,6 s; antes, e2e/smoke.mjs: 80 s hasta las passkeys (research_lab)'),
  ('overlap', 'favorable', 'observed',
   'Sustituye a puppeteer-core y al ejecutor propio de e2e/smoke.mjs: el arranque de Edge leyendo DevToolsActivePort (puppeteer.launch no arrancaba Edge), los pasos y los avisos hechos a mano. axe-core sigue igual.',
   'e2e/smoke.mjs:28-56 y 88 (research_lab, antes del cambio); CLAUDE.md, «Turnstile y navegadores automatizados»'),
  ('fit', 'favorable', 'observed',
   'La guía de pruebas de Next.js 16.5 lo recomienda, y @next/playwright añade instant() para Cache Components, que está pendiente. Edge 158 arranca con channel msedge en 0,6 s, y el autenticador WebAuthn virtual funciona por CDP.',
   'node_modules/next/dist/docs/app/guides/testing/playwright.md; prueba de lanzamiento del 05/12/2026 (research_lab)')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

insert into public.tool_adoptions (tool_id, workspace_id, extent, version, adopted_on, notes) values (
  (select id from public.tools where name = 'microsoft/playwright'),
  (select id from public.workspaces where name = 'research_lab'),
  'full', '1.65.2', '2026-12-05',
  'Dependencia de desarrollo fija (@playwright/test 1.65.2), con el Edge del sistema. Sustituye a puppeteer-core, que se quitó. La e2e es un archivo por área en e2e/ y arranca su app en el 3001 (playwright.config.ts).'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'adoption: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'microsoft/playwright') is distinct from array[8, 8, 0, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
if (select count(*) from public.v_tool_inventory where tool_name = 'microsoft/playwright') <> 1 then
  raise exception 'inventory does not have the adoption';
end if;
