-- serafimcloud/21st (2026-12-13), in project HER-1: the source of the 21st.dev website, a community marketplace of
-- shadcn/ui-based React components installed with `npx shadcn add`. Evaluated at commit b96d84d (2025-05-28, it has no
-- releases) for any of the user's projects (global): the registry as the thing the user would use, with this repo as
-- evidence of how it works. Read without running anything: README, the registry route and its licenses; the user's
-- repositories searched for shadcn and Radix. Recommendation and decision (the user, the same day): do not adopt it.
-- First evaluation of this tool: its known version is the evaluated commit.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.tools (name, kind, repo_url, license, maintainer, notes, latest_version, latest_checked_on) values (
  'serafimcloud/21st', 'service', 'https://github.com/serafimcloud/21st', 'MIT', '21st Labs Inc. (Serafim)',
  'Código de la web 21st.dev (Next.js 14, Supabase, Clerk, Cloudflare R2, Amplitude): un mercado comunitario de componentes React y Tailwind sobre shadcn/ui y Radix, que se instalan con npx shadcn add "https://21st.dev/r/<autor>/<componente>". El repositorio público no cambia desde el 28/05/2025; la web sigue y ya no es este código.',
  'b96d84dcf748d5e56f2f72f2bab9a4f7f33574cf', '2026-12-13'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'serafimcloud/21st'),
  null,
  '¿Me sirven los componentes del registro de 21st.dev en mis proyectos, actuales o futuros?',
  'completed', 'b96d84dcf748d5e56f2f72f2bab9a4f7f33574cf', '2026-12-13',
  'reject',
  'Se leyó en el commit b96d84d (28/05/2025) sin ejecutar nada: el README, la ruta del registro (api/r) y la lista de licencias. El repositorio va 18 meses por detrás de la web: no se miró la web en vivo, sus planes actuales ni su servidor MCP Magic, que está en otro repositorio.',
  'reject', '2026-12-13',
  'Decidido por el usuario el 13/12/2026: no adoptar. El repositorio es el código de la web, congelado, y no es algo que se use; el registro no encaja en research_lab (Radix y variables de tema de shadcn frente a Base UI y los tokens del DESIGN.md) y en los repositorios con shadcn traería código de la comunidad sin revisar y el estilo de cada autor. Si un componente concreto hace falta en un repositorio con shadcn: copiarlo a mano tras leer su código y su licencia, y adaptarlo al DESIGN.md de ese proyecto.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'serafimcloud/21st')),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'La plataforma es MIT. Cada componente lleva la licencia que elige su autor: MIT, Apache o BSD, pero también LGPL o MPL, así que hay que mirarla en cada uno.',
   'LICENSE; apps/web/lib/licenses.ts'),
  ('maintenance', 'unfavorable', 'observed',
   'El repositorio público no tiene commits desde el 28/05/2025 y tiene 131 issues abiertos; la web ha seguido, así que este código ya no dice lo que hace hoy. Un autor firma 717 de sus 1055 commits.',
   'gh api repos/serafimcloud/21st; git log por meses; git shortlog -sn'),
  ('footprint', 'unfavorable', 'read',
   'Cada npx shadcn add escribe en el proyecto el componente, los componentes de la comunidad de los que depende, los paquetes de npm que declaró su autor y extensiones de Tailwind y de CSS global (animaciones, keyframes).',
   'apps/web/app/api/r/[username]/[component_slug]/route.ts:111-141,290-335; README.md:111-123'),
  ('security', 'unfavorable', 'read',
   'Publica cualquiera, y el registro sirve cualquier componente por su enlace sin filtrar por revisión, así que se puede instalar antes de que nadie lo revise. Una sola persona revisa, y solo para decidir qué se destaca.',
   'apps/web/app/api/r/[username]/[component_slug]/route.ts:173-180; README.md:39-47'),
  ('privacy', 'favorable', 'read',
   'El CLI solo descarga; el servidor cuenta cada descarga y la web usa Amplitude en el navegador. No se envía nada del código del proyecto.',
   'apps/web/app/api/r/[username]/[component_slug]/route.ts:264; README.md:138; apps/web/app/providers.tsx'),
  ('cost', 'favorable', 'read',
   'Instalar componentes es gratis según este código. Los planes actuales de la web no se pueden comprobar desde este repositorio.',
   'README.md:109-123'),
  ('overlap', 'favorable', 'inferred',
   'Solo se solapa en los componentes básicos, que ya dan shadcn/ui en los repositorios con shadcn y Base UI con los componentes propios en research_lab. Lo que añade, bloques y componentes vistosos de la comunidad, no lo cubre ninguna librería que use el usuario.',
   'package.json y components.json de los repositorios locales; CLAUDE.md de research_lab («Anatomía de un componente compartido»)'),
  ('fit', 'unfavorable', 'read',
   'research_lab no puede usarlos tal cual: están hechos con Radix y las variables de tema de shadcn (hsl(var(--background))), y research_lab usa Base UI y los tokens de su DESIGN.md con la paleta por defecto de Tailwind apagada. En contract-editor o shots-bar se instalarían, pero cada uno trae el aspecto de su autor y sus extensiones de Tailwind, que el DESIGN.md del proyecto tendría que absorber, y ninguno de los dos tiene todavía DESIGN.md.',
   'README.md:64-67,99; CLAUDE.md de research_lab («Frontend»); components.json de contract-editor y shots-bar; research/tools/2026-12-04_frontend-design.sql:26')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'serafimcloud/21st') is distinct from array[8, 4, 4, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
