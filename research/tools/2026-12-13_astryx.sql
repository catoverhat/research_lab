-- meta/astryx (2026-12-13), in project HER-1: Meta's open source design system (150+ React 19 components styled with
-- StyleX, themes as CSS custom properties, a CLI and an agent skill), evaluated at commit b6a3c3c (21 after v0.7.24)
-- for any of the user's projects (global). Read without running anything: README, the Claude plugin, the CLI (init,
-- agent docs, network calls) and the npm manifests; compared with the UI layers of the user's repositories.
-- Recommendation and decision (the user, the same day): do not adopt it. First evaluation of this tool: its known
-- version is the evaluated commit.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.tools (name, kind, repo_url, license, maintainer, notes, latest_version, latest_checked_on) values (
  'meta/astryx', 'library', 'https://github.com/meta/astryx', 'MIT', 'Meta',
  'Sistema de diseño de Meta, usado dentro de la empresa ocho años y abierto en 2026: más de 150 componentes de React 19 con estilos de StyleX (se usan con su CSS ya compilado), siete temas hechos de propiedades CSS, un CLI (documentación, plantillas, codemods, temas) y una skill para agentes. En beta (0.7.x).',
  'b6a3c3c5d5433bc555fd358a2d5cd96a7673e7fa', '2026-12-13'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'meta/astryx'),
  null,
  '¿Me sirve como sistema de componentes en mis proyectos web, actuales o futuros?',
  'completed', 'b6a3c3c5d5433bc555fd358a2d5cd96a7673e7fa', '2026-12-13',
  'reject',
  'Se leyó en el commit b6a3c3c (21 después de v0.7.24) sin ejecutar nada: el README, el plugin de Claude, el CLI (init, los textos para agentes y sus llamadas de red) y los manifiestos de npm. No se instaló ni se pintó ningún componente, no se comprobó su accesibilidad, no se miró si sus versiones de npm llevan procedencia, y las 13000 aplicaciones de Meta son una cifra suya.',
  'reject', '2026-12-13',
  'Decidido por el usuario el 13/12/2026: no adoptar ahora. Sustituiría la capa de interfaz ya elegida (Base UI con componentes propios en research_lab, shadcn en los demás) y sigue en beta con cambios incompatibles frecuentes. Para evaluarla otra vez: al empezar una app web nueva con React 19, antes de elegir sus componentes, compararla (mejor ya en 1.0) con Base UI o shadcn, con el DESIGN.md del proyecto pasado a un tema de Astryx; la skill, solo en ese proyecto y nunca global.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'meta/astryx')),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'MIT.',
   'LICENSE; README.md:162-164'),
  ('maintenance', 'favorable', 'observed',
   'De la organización verificada de Meta: 162 autores en seis meses (el primero con el 45 % de los commits), 1705 commits y 9 versiones en los últimos 30 días. Pero está en beta (0.7.x), tiene 915 issues abiertos y su changelog menciona cambios incompatibles 49 veces; el CLI trae codemods (upgrade) para ellos.',
   'gh api repos/meta/astryx y orgs/meta; git shortlog y git rev-list desde el 13/06/2026; etiquetas del último mes; packages/core/CHANGELOG.md; packages/cli/api/upgrade'),
  ('footprint', 'unfavorable', 'observed',
   'El paquete core ocupa 39,5 MB sin comprimir en npm y el CLI 27 MB (Babel, jscodeshift, esbuild-wasm, PostCSS). Necesita React 19 y StyleX y trae su propio CSS compilado. El init de un proyecto añade un bloque gestionado a AGENTS.md y al CLAUDE.md del proyecto.',
   'npm view @astryxdesign/core y @astryxdesign/cli (dependencies, peerDependencies, dist.unpackedSize); README.md:40-62; packages/cli/foundation/agent-docs/agent-docs.mjs:1-30'),
  ('security', 'favorable', 'read',
   'El plugin de Claude es solo una skill: sin hooks ni servidor MCP. init se niega a escribir en el CLAUDE.md de la carpeta personal, porque lo leen todos los proyectos. La accesibilidad se prueba con axe en 36 archivos de tests del core.',
   'plugins/astryx/; .claude-plugin/marketplace.json; packages/cli/foundation/agent-docs/agent-docs-target.mjs:23-37; búsqueda de axe en packages/core'),
  ('privacy', 'favorable', 'read',
   'Sin telemetría en el CLI. Solo descarga un tema de la fuente que se le da, entradas de blog e imágenes remotas al renderizar. Existe un servidor MCP alojado en astryx.atmeta.com, solo si se añade.',
   'Búsqueda de telemetry, fetch y URLs en packages/cli; packages/cli/assets/docs/working-with-ai.doc.mjs:238-273'),
  ('cost', 'favorable', 'observed',
   'Gratis. La skill ocupa 2,7 KB y la documentación la da el CLI cuando se pide.',
   'plugins/astryx/skills/astryx/SKILL.md; README.md:64-82'),
  ('overlap', 'unfavorable', 'observed',
   'Sustituiría, no completaría, lo que ya hay: Base UI con componentes propios y tokens de Tailwind en research_lab; shadcn/ui con Radix en contract-editor y shots-bar.',
   'CLAUDE.md de research_lab («Anatomía de un componente compartido»); research/tools/2026-12-06_base-ui-scope.sql; components.json de contract-editor y shots-bar'),
  ('fit', 'unfavorable', 'read',
   'En research_lab supondría rehacer la capa de interfaz, contra CLAUDE.md (sin dependencias que la fase no necesite) y la elección de Base UI del 06/12/2026. Su skill global se activa con cualquier trabajo de interfaz, maquetación, estilos o temas, así que llevaría al agente de research_lab hacia Astryx. No lee un DESIGN.md, aunque sus temas son propiedades CSS y los tokens de un DESIGN.md se podrían pasar a un tema a mano. calfit es React Native y no puede usarlo.',
   'plugins/astryx/skills/astryx/SKILL.md:3; búsqueda de DESIGN.md en packages/cli (sin resultados); README.md:33-35; package.json de calfit')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'meta/astryx') is distinct from array[8, 5, 3, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
