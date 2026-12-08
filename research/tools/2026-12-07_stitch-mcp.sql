-- Evaluation of the Stitch MCP server (2026-12-07), in project HER-1: Google's hosted server at
-- https://stitch.googleapis.com/mcp. It has no public code, so it was read through Google Labs' repos that
-- document and call it: google-labs-code/stitch-skills at 7a82e1b and google-labs-code/stitch-sdk at f6aa86c.
-- A user-scope MCP is available in every repo, so the evaluation is global; research_lab is its first use.
-- Nothing is installed or connected. Run with research/run-as-owner.mjs (see its header).
-- Each statement checks how many rows it wrote; any mismatch aborts all.

insert into public.tools (name, kind, repo_url, license, maintainer, notes) values (
  'stitch.googleapis.com/mcp', 'mcp_server', 'https://stitch.withgoogle.com/docs/mcp/setup/',
  'Servicio de Google (condiciones de Stitch); stitch-skills y stitch-sdk, Apache-2.0', 'Google (Stitch, Google Labs)',
  'Servidor MCP remoto de Google Stitch, por HTTP, con clave de API (cabecera X-Goog-Api-Key) o con OAuth de Google Cloud. Crea proyectos, genera pantallas desde texto, las edita, hace variantes, devuelve su HTML y su captura, y crea un sistema de diseño a partir de un DESIGN.md y lo aplica a las pantallas. Tiene dos versiones de herramientas (V1 y V2).'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, conditions, limitations, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'stitch.googleapis.com/mcp'),
  null,
  '¿Conviene conectarlo a nivel de usuario para las rondas de diseño con Stitch, primero en research_lab y después en los demás repos con interfaz?',
  'completed',
  'Servicio alojado, sin versión pública; leído en google-labs-code/stitch-skills@7a82e1be1659aa5c1f3d99fdb5b4b34f4664e71a y google-labs-code/stitch-sdk@f6aa86cde10c3f490acf09a63cc044582a50821d',
  '2026-12-07',
  'adopt_with_conditions',
  'Antes de conectarlo, leer en el navegador la configuración y las condiciones de Stitch (límites, precio y qué guarda Google). Conectarlo a nivel de usuario (claude mcp add --transport http --scope user), con la clave en la configuración del usuario o en una variable de entorno, nunca en un repo. Solo el servidor: las skills de stitch-skills se evalúan aparte (algunas preautorizan Bash y escriben .stitch/ en el proyecto). Se usa cuando el usuario pide una ronda de diseño, subiendo antes el DESIGN.md del proyecto como sistema de diseño, para que Stitch lo siga; las pantallas que devuelve son referencia (docs/design/stitch/), no código para la app. Solo ejemplos inventados en los prompts, como ya pide el kit.',
  'No se conectó ni se probó: no hay clave. La documentación oficial (stitch.withgoogle.com/docs/mcp) solo se ve con JavaScript y no se pudo leer: la lista exacta de herramientas, los límites, el precio y la retención de datos quedan sin comprobar. Las herramientas salen de las skills y del SDK de Google Labs, que distinguen dos versiones del servidor.',
  'Pedido por el usuario el 07/12/2026 («check if stitch has an mcp», y después «evaluate it and record it in HER-1»). Sin decisión todavía.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations where tool_id = (select id from public.tools where name = 'stitch.googleapis.com/mcp')),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'El servidor es un servicio de Google, con sus condiciones (no leídas, ver limitaciones). Los repos que lo documentan y lo llaman, stitch-skills y stitch-sdk, son Apache-2.0. Usarlo no mete código ajeno en los repos.',
   'stitch-skills/LICENSE; stitch-sdk/LICENSE (API de GitHub: Apache-2.0)'),
  ('maintenance', 'favorable', 'read',
   'stitch-skills: 64 commits en los últimos 30 días y 29 personas. stitch-sdk: ningún commit en 30 días (último el 05/11/2026). El servidor cambia: las skills comprueban si expone la versión V1 (list_projects, get_screen) o la V2 (project_list, canvas_list, file_get) antes de llamarlo.',
   'api.github.com (commits desde el 07/11/2026, contributors); stitch-skills plugins/stitch-build/skills/remotion/SKILL.md:43'),
  ('footprint', 'favorable', 'read',
   'Remoto por HTTP: no instala nada. Conectarlo es una entrada en la configuración MCP del usuario con la URL y la cabecera de la clave.',
   'stitch-skills/README.md:7-41 (claude mcp add --transport http stitch https://stitch.googleapis.com/mcp --header "X-Goog-Api-Key: …" --scope user)'),
  ('security', 'favorable', 'inferred',
   'HTTPS contra un dominio de Google. La clave queda en texto plano en la configuración del usuario: quien la tenga accede a los proyectos de Stitch; el README pide no subirla nunca a git. El HTML que devuelve es contenido generado que el agente lee como dato, no como instrucciones. Las skills que preautorizan Bash no forman parte de esta evaluación.',
   null),
  ('privacy', null, 'inferred',
   'Sin determinar. Lo que se le envía (prompts, el DESIGN.md subido como sistema de diseño, las pantallas generadas) queda en la cuenta de Google del usuario; qué conserva Google y cuánto tiempo no se pudo leer. El kit de research_lab ya trabaja solo con ejemplos inventados, sin capturas ni datos reales.',
   null),
  ('cost', null, 'inferred',
   'Sin determinar. No se pudieron leer los límites ni el precio de Stitch. En contexto, cada sesión carga las definiciones de sus herramientas; en Claude Code se cargan bajo demanda.',
   null),
  ('overlap', 'favorable', 'observed',
   'Nada de lo que ya se usa genera o trae pantallas de Stitch. Hoy el usuario pega los prompts en la web de Stitch, exporta el DESIGN.md y el HTML, y se los pasa al agente a mano.',
   'docs/design/stitch-kit.md, «Cómo usarlo», pasos 1 a 5'),
  ('fit', 'favorable', 'read',
   'Cubre los pasos manuales del kit: crear el proyecto, generar pantallas desde los prompts, editarlas y hacer variantes, y traer su HTML y su captura. Además puede crear un sistema de diseño a partir de un DESIGN.md y aplicarlo a las pantallas, que es lo que pide la regla del usuario: las herramientas de diseño siguen el DESIGN.md del proyecto.',
   'stitch-sdk/README.md:16-20, 72, 79; stitch-skills plugins/stitch-design/skills/code-to-design/SKILL.md:67 (create_design_system_from_design_md); plugins/stitch-design/skills/manage-design-system/SKILL.md:3-5; plugins/stitch-design/skills/generate-design/SKILL.md:34')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'stitch.googleapis.com/mcp') is distinct from array[8, 6, 0, 0, 2, 0] then
  raise exception 'summary does not match';
end if;
