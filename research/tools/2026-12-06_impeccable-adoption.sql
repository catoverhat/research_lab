-- Adoption of Impeccable's detector in research_lab's e2e (2026-12-06), decided by the user after the
-- comparison with axe-core (2026-12-06_impeccable-vs-axe.sql). Only the detector: not the skill, not its hooks.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

update public.tool_evaluations
set conditions = 'Solo el detector, como dependencia de desarrollo fija (impeccable 4.13.3, motor 0.1.37), dentro de la e2e: cada captura pasa axe-core y después el detector, por el puerto de DevTools de su worker, sin avisos (--no-advisory) y con DO_NOT_TRACK=1. Ni la skill ni sus hooks. Un falso positivo se exime en su elemento (data-impeccable-ignore) o, si es de la página entera, en esa captura (shot con waive), siempre con su motivo.',
    notes = 'Confirmado por el usuario: no adoptar la skill ni los hooks en research_lab; tras la prueba y la comparación con axe-core, el detector va en la e2e. Versión 4.13.3 (motor 0.1.37).'
where tool_id = (select id from public.tools where name = 'pbakaus/impeccable')
  and workspace_id = (select id from public.workspaces where name = 'research_lab');
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_adoptions (tool_id, workspace_id, extent, version, adopted_on, evaluation_id, notes) values (
  (select id from public.tools where name = 'pbakaus/impeccable'),
  (select id from public.workspaces where name = 'research_lab'),
  'partial', '4.13.3', '2026-12-06',
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'pbakaus/impeccable')
     and workspace_id = (select id from public.workspaces where name = 'research_lab')),
  'Solo el detector, en la e2e (e2e/fixtures.ts, shot): tras axe-core, impeccable detect --cdp en cada captura (escritorio, móvil, oscuro e impresión), sin avisos y con DO_NOT_TRACK=1; falla al final si hay hallazgos. Tres exenciones con su motivo: el marco de Table (nested-cards: marca el área que se desplaza), el formulario de evaluación (repeated-container-text: «Sin evaluar» en cada escala) y el menú del móvil abierto (text-occlusion). Añade unos 18 s a la e2e completa. La regla está en CLAUDE.md, «Frontend».'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'adoption: % rows', n; end if;
