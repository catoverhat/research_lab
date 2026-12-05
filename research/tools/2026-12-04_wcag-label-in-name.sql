-- WCAG 2.2, SC 2.5.3 Label in Name (2026-12-04), in project HER-1: the search for a skill that covers it
-- (a project conclusion) and the evaluation of axe-core, which checks it automatically. Nothing installed.
-- Run with research/run-as-owner.mjs (see its header). owner_id comes from auth.uid().
-- Each statement checks how many rows it wrote; any mismatch aborts all.

insert into public.findings (project_id, statement, evidence_level) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  'No existe una skill dedicada al SC 2.5.3 (Label in Name) de WCAG 2.2: las de accesibilidad lo tratan dentro de WCAG en general. Revisadas el 04/12/2026: web-design-guidelines (no lo menciona), ehmo/platform-design-skills (la mejor explicación, rechazada por otros motivos), leahycc/claude-skills wcag-accessibility (con ejemplos; un commit de un autor), addyosmani/web-quality-skills accessibility (una fila de tabla) y las tres de accesibilidad de wshobson/agents (no lo nombran). Para comprobarlo sirve la regla label-content-name-mismatch de axe-core, activa por defecto desde la 4.14.0.',
  'preliminary'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'finding: % rows', n; end if;

insert into public.tools (name, kind, repo_url, license, maintainer, notes) values (
  'dequelabs/axe-core', 'library', 'https://github.com/dequelabs/axe-core', 'MPL-2.0', 'Deque Systems',
  'Motor de pruebas automáticas de accesibilidad: se inyecta en la página y devuelve las infracciones por regla, etiquetadas por criterio de WCAG (por ejemplo, label-content-name-mismatch para el SC 2.5.3).'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, conditions, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'dequelabs/axe-core'),
  (select id from public.workspaces where name = 'research_lab'),
  '¿Sirve para comprobar en la e2e el objetivo WCAG 2.2 AA, en especial el SC 2.5.3?',
  'completed', '4.14.1', '2026-12-04',
  'adopt_with_conditions',
  'Solo axe-core, fijado a 4.14.1 como dependencia de desarrollo, sin @axe-core/puppeteer: este exige puppeteer completo como dependencia par, y la e2e usa puppeteer-core. Se inyecta axe.source con page.evaluate en las pantallas que la e2e ya recorre, con las etiquetas wcag2a, wcag2aa, wcag21a, wcag21aa y wcag22aa. Primero ver qué infracciones salen hoy y decidir cada una; ninguna regla se desactiva sin anotar por qué. Cada actualización de axe-core es una evaluación nueva.',
  'No se ejecutó: se leyó el paquete 4.14.1 descargado con npm pack, sin instalarlo. No se midió cuántas infracciones tiene hoy la app ni cuánto alarga la e2e. Las reglas automáticas cubren solo una parte de WCAG y no sustituyen la revisión de ui-ux-reviewer. Según Deque, la regla del SC 2.5.3 da por buenos nombres que no empiezan por el texto visible, que pueden fallar con Voice Control de Apple.',
  null, null,
  'Pendiente: el usuario aprueba añadir la dependencia.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'dequelabs/axe-core') and revision = '4.14.1'),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'MPL-2.0: el copyleft es por archivo y solo obliga a quien modifica sus archivos y los distribuye. Como dependencia de desarrollo de la e2e, no se distribuye con la app.',
   'package/LICENSE; package/package.json (license)'),
  ('maintenance', 'favorable', 'read',
   'De Deque Systems: 105 versiones publicadas, 9 de ellas en 2026; la última, 4.14.1, del 16/11/2026.',
   'npm view axe-core time'),
  ('footprint', 'favorable', 'read',
   'Un paquete sin dependencias (3,4 MB sin comprimir) y sin scripts de instalación. @axe-core/puppeteer añadiría puppeteer completo, con su navegador, como dependencia par.',
   'npm view axe-core@4.14.1 dependencies = {}; package/package.json (scripts, sin install ni postinstall); npm view @axe-core/puppeteer peerDependencies'),
  ('security', 'favorable', 'read',
   'No ejecuta nada al instalarse: se ejecuta dentro de la página que se prueba, en la e2e local.',
   'package/package.json (scripts)'),
  ('privacy', 'favorable', 'read',
   'Sin telemetría: la única petición de red de axe.js descarga las hojas de estilo que la propia página importa.',
   'package/axe.js (XMLHttpRequest en la precarga de CSS, importedUrls)'),
  ('cost', 'favorable', 'inferred',
   'Gratis. Alarga la e2e lo que tarde cada análisis, sin medir todavía.',
   null),
  ('overlap', 'favorable', 'observed',
   'ui-ux-reviewer y web-design-guidelines revisan leyendo el código y las capturas, y la e2e solo comprueba recortes en el móvil. Ninguna herramienta del inventario comprueba WCAG de forma automática.',
   '.claude/agents/ui-ux-reviewer.md; e2e/smoke.mjs:121-138 (research_lab)'),
  ('fit', 'favorable', 'read',
   'La regla label-content-name-mismatch (SC 2.5.3) ya no lleva la etiqueta experimental y corre por defecto, y existen las etiquetas de WCAG 2.2 AA. Funciona con puppeteer-core inyectando axe.source.',
   'package/axe.js (label-content-name-mismatch: tags wcag21a, wcag253; wcag22aa); e2e/smoke.mjs:10 (research_lab)')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'dequelabs/axe-core') is distinct from array[8, 8, 0, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
