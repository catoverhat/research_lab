-- lucasmarkes/hairline (2026-12-13), in project HER-1: a library of 33 isometric line figures that answer the pointer,
-- for React and any DOM, with two agent skills (hairline-create, hairline-adopt). Evaluated at commit 034f4bf (after
-- v0.5.1) for any of the user's projects (global). Read without running anything: README, the package manifest and its
-- source for network calls, the skills and their scripts; the DESIGN.md files of research_lab and calfit and the
-- user's sites checked for a place to use it. Recommendation and decision (the user, the same day): do not adopt it.
-- First evaluation of this tool: its known version is the evaluated commit.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.tools (name, kind, repo_url, license, maintainer, notes, latest_version, latest_checked_on) values (
  'lucasmarkes/hairline', 'library', 'https://github.com/lucasmarkes/hairline', 'MIT', 'Lucas Marques',
  'Librería (@lucasmarkes/hairline) de 33 figuras isométricas de líneas (un portátil, una terminal, un grafo de commits, taquillas…) que responden al puntero, para React o cualquier DOM, con un tema de seis propiedades CSS. Trae dos skills para agentes: hairline-create dibuja una figura nueva a partir de una idea y hairline-adopt convierte un SVG en figura.',
  '034f4bf9902c6adcf3cf39d82f85e6010cb4e094', '2026-12-13'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'lucasmarkes/hairline'),
  null,
  '¿Me sirven sus figuras interactivas, o sus skills para crearlas, en mis proyectos actuales o futuros?',
  'completed', '034f4bf9902c6adcf3cf39d82f85e6010cb4e094', '2026-12-13',
  'reject',
  'Se leyó en el commit 034f4bf (posterior a v0.5.1, del 14/10/2026) sin ejecutar nada: el README, el package.json de la librería, su código buscando llamadas de red, y las dos skills con sus scripts. No se ejecutó ni se vio cómo se ve o se mueve, y no se leyó el código de las 33 figuras.',
  'reject', '2026-12-13',
  'Decidido por el usuario el 13/12/2026: no adoptar por ahora. Está bien hecha y es ligera, pero ningún proyecto activo tiene sitio para ella: el DESIGN.md de research_lab excluye las ilustraciones y calfit es React Native, sin DOM. Para evaluarla otra vez: cuando se haga o se retome una landing o un portafolio (catoverhat.github.io, remix-portfolio, architect-onepage); antes de usarla, añadir el estilo de ilustración al DESIGN.md de ese proyecto y pasar label en español.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'lucasmarkes/hairline')),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'MIT, la librería y las skills.',
   'LICENSE; packages/hairline/package.json:4'),
  ('maintenance', 'favorable', 'observed',
   '4889 estrellas y 7 issues abiertos, con CI, pruebas en navegador, presupuestos de tamaño y versiones publicadas en npm con procedencia SLSA. Pero tiene dos meses y medio, no ha llegado a la 1.0, una sola persona firma sus 197 commits y no hay nada nuevo desde el 13/11/2026.',
   'gh api repos/lucasmarkes/hairline; git shortlog -sn; npm view @lucasmarkes/hairline dist.attestations; .github/workflows/ci.yml'),
  ('footprint', 'favorable', 'read',
   'Sin dependencias; React es opcional. Una figura ocupa como mucho 6,4 kB y las 33 juntas 42,3 kB. Sus estilos no tienen especificidad, así que cualquier regla del proyecto gana sin !important, y en el servidor deja una caja vacía de 5:4 para que nada se mueva.',
   'packages/hairline/package.json:2-35,82-92; README.md:23,127,134'),
  ('security', 'favorable', 'read',
   'La librería no hace llamadas de red. La única pega está en la skill de crear: la primera vez, su comprobador instala playwright-core@1 (sin fijar dentro de la v1) desde npm en una carpeta de caché. Las skills se instalan con un CLI de terceros (npx skills add); copiarlas a mano desde un commit fijado lo evita.',
   'Búsqueda de fetch y URLs en packages/hairline/src; skills/hairline-create/look.mjs:95-121; README.md:141-143'),
  ('privacy', 'favorable', 'read',
   'Sin telemetría ni llamadas de red, ni en la librería ni en las skills, salvo esa instalación de npm.',
   'Búsqueda de fetch, http y child_process en packages/hairline/src y skills/'),
  ('cost', 'favorable', 'observed',
   'Gratis. Las skills solo se activan cuando se pide una figura de Hairline, y una pasada lee unos 37 KB de instrucciones.',
   'skills/hairline-create/SKILL.md:3; skills/hairline-adopt/SKILL.md:3; wc -c de los .md de las skills'),
  ('overlap', 'favorable', 'inferred',
   'Nada de lo que usa el usuario dibuja ilustraciones interactivas; las gráficas de research_lab muestran datos, no decoran.',
   'package.json de los repositorios locales; src/shared/charts de research_lab'),
  ('fit', 'unfavorable', 'observed',
   'El DESIGN.md de research_lab dice que no usa ilustraciones decorativas. calfit es React Native, sin DOM donde dibujar, y ya tiene su propio estilo de ilustración. Su sitio natural sería una landing o un portafolio (catoverhat.github.io, remix-portfolio, architect-onepage), y ninguno está activo. Además sus figuras traen el nombre accesible en inglés: una interfaz en español tendría que pasar label.',
   'docs/design/DESIGN.md:207 de research_lab; package.json y docs/design.md:138-148 de calfit; git log de los repositorios locales; README.md:104')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'lucasmarkes/hairline') is distinct from array[8, 7, 1, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
