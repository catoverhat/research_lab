-- Evaluation of the Stitch CLI (2026-12-07), in project HER-1: the npm package @google/stitch 0.13.0, with its
-- bundled skills. Its docs page (stitch.google.com/docs/cli/overview) only renders with JavaScript, so the published
-- package was read instead (README, skills/design/stitch/SKILL.md and the minified dist/cli.js), without installing
-- or running it. Its source is not in google-labs-code/stitch-sdk, the repo it declares (only packages/sdk).
-- A global install serves every repo, so the evaluation is global. Run after 2026-12-07_stitch-mcp.sql (overlap).
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.tools (name, kind, repo_url, license, maintainer, notes) values (
  '@google/stitch', 'cli', 'https://www.npmjs.com/package/@google/stitch',
  'Apache-2.0', 'Google (Stitch, Google Labs)',
  'CLI de Google Stitch («Agent-first CLI and MCP server»): genera, edita y hace variantes de pantallas, gestiona sistemas de diseño y sube un DESIGN.md, como el servidor MCP; además captura páginas de la app local para subirlas a Stitch, instala su skill para agentes, trae su propio servidor MCP local y, en experimental, Loop (une un repo de GitHub con Stitch para que proponga cambios).'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, conditions, limitations, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = '@google/stitch'),
  null,
  '¿Conviene instalar el CLI de Stitch, con su skill, además del servidor MCP ya conectado?',
  'completed',
  'npm @google/stitch@0.13.0 (sha512-9gXlb9t8zThBvHWKyZ9htkMax/IHhtJyv0TjSintgO8j4KyEiMaXY48goxz4vNcMXZFu/grw7Pqn7t7PTVxDSQ==); su código no está en google-labs-code/stitch-sdk@f6aa86c',
  '2026-12-07',
  'reject',
  'Volver a evaluarlo solo si hace falta llevar pantallas de la app a Stitch. Entonces: con una base local de datos inventados (no los importados), con DO_NOT_TRACK=1, con la skill copiada a .claude/skills y sin Loop.',
  'No se instaló ni se ejecutó. La página de la documentación solo se ve con JavaScript y no se pudo leer. El código del CLI solo está publicado minificado (dist/cli.js, 4,3 MB): se buscaron en él las credenciales, la telemetría y lo que escribe, no se revisó entero. No se leyó entera la skill de Loop ni se ejecutó stitch privacy show.',
  'Pedido por el usuario el 07/12/2026 («check the skill cli page», y después «record both in HER-1»). Sin decisión todavía.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence, related_tool_id)
select
  (select id from public.tool_evaluations where tool_id = (select id from public.tools where name = '@google/stitch')),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence,
  (select id from public.tools where name = v.related)
from (values
  ('license', 'favorable', 'read',
   'Apache-2.0. Su código fuente no es público: el repo que declara, google-labs-code/stitch-sdk, solo tiene packages/sdk.',
   'package.json y LICENSE del paquete; api.github.com/repos/google-labs-code/stitch-sdk/contents/packages', null),
  ('maintenance', 'favorable', 'read',
   'Publicado por la cuenta de npm de Google (google-wombot): 9 versiones desde el 01/10/2026, la estable 0.13.0 el 17/11/2026 y la 0.14.0-next.1 el 04/12/2026. Antes de 1.0, y Loop es experimental: el README avisa de que puede cambiar sin versión mayor. El último commit del repo que declara es del 05/11/2026.',
   'npm view @google/stitch time maintainers; README «Known limitations»; api.github.com (commits de stitch-sdk)', null),
  ('footprint', 'unfavorable', 'read',
   'Instalación global (npm install -g, Node 20 o más), 4,9 MB y 101 archivos, una dependencia (zod) y sin scripts de instalación. Escribe ~/.stitch/ (credentials.json, telemetry_id, caché) y, en el repo, .stitch.json y .stitch/ (capturas). Su skill va a .agents/skills o ~/.agents/skills, no a .claude/skills, y stitch mcp install añade un servidor MCP local a ~/.claude.json, Cursor, VS Code o Claude Desktop. El servidor MCP ya conectado no instala nada.',
   'npm view @google/stitch dist bin scripts dependencies; README «Install», «Configuration», «capture», «agent-skills»; dist/cli.js (rutas de credentials.json, telemetry_id y mcp install)', null),
  ('security', 'unfavorable', 'read',
   'Inicia sesión con OAuth de Google y guarda los tokens en ~/.stitch/credentials.json; la clave va en STITCH_API_KEY y también la lee de un archivo dotenv. Como el código solo se publica minificado, no se puede revisar entero. Loop pide instalar la GitHub App de Stitch con acceso a los repos.',
   'README «Authentication» y «Experimental: Loop workspaces»; dist/cli.js (lectura de credenciales y dotenv)', null),
  ('privacy', 'unfavorable', 'read',
   'Telemetría activada por defecto: cada petición lleva la cabecera X-Goog-Api-Client con el sistema, la versión de Node, el comando y un identificador de instalación (~/.stitch/telemetry_id); se apaga con DO_NOT_TRACK=1, STITCH_TELEMETRY=0 o STITCH_NO_TELEMETRY=1. stitch capture sube las páginas de la app local tal como se ven: quita de la captura los valores de los .env que parecen secretos, no los datos de la página, y la app local muestra los datos de investigación importados. Loop sube el código del repo. Qué guarda Google sigue sin leerse.',
   'dist/cli.js (cabecera de telemetría, variables que la apagan y limpieza de las capturas); README «capture» y «Experimental: Loop workspaces»', null),
  ('cost', null, 'inferred',
   'Sin determinar. Ni el README ni el código hablan de créditos: el CLI solo reintenta cuando llega a un límite de uso. Gastaría los mismos créditos de la cuenta que el servidor MCP (400 al día); cuántos gasta cada generación no se sabe.',
   null, null),
  ('overlap', 'unfavorable', 'read',
   'Repite lo que ya hace el servidor MCP de Stitch conectado: generar, editar y hacer variantes de pantallas, los sistemas de diseño y subir el DESIGN.md. Para mirar o capturar la app local ya está playwright-cli.',
   'README «Commands»; herramientas del servidor MCP (hallazgo de HER-1 del 07/12/2026)', 'stitch.googleapis.com/mcp'),
  ('fit', 'unfavorable', 'read',
   'Lo que añade al servidor MCP es capturar la app para rediseñarla en Stitch, y Loop. El kit de Stitch de research_lab va al revés: de prompts con ejemplos inventados a pantallas de referencia, sin capturas ni datos reales. Sus dos novedades envían a Google lo que el kit deja fuera: las páginas con los datos importados y el código del repo privado.',
   'docs/design/stitch-kit.md; README del paquete', null)
) as v(criterion, result, basis, statement, evidence, related);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = '@google/stitch') is distinct from array[8, 2, 5, 0, 1, 0] then
  raise exception 'summary does not match';
end if;
