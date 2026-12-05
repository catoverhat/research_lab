-- The user's decision on axe-core 4.14.1 (evaluated in 2026-12-04_wcag-label-in-name.sql) and its adoption
-- in research_lab, in project HER-1. Run with research/run-as-owner.mjs (see its header).
-- Each statement checks how many rows it wrote; any mismatch aborts all.

update public.tool_evaluations
set decision = 'adopt_with_conditions', decided_on = '2026-12-04',
    notes = 'Confirmado por el usuario: adoptar con las condiciones recomendadas. Primer análisis: 11 capturas con link-in-text-block (SC 1.4.1 Use of Color, nivel A), porque los enlaces solo se subrayaban al pasar el ratón. El usuario decidió subrayarlos siempre; ninguna regla quedó desactivada.'
where tool_id = (select id from public.tools where name = 'dequelabs/axe-core') and revision = '4.14.1';
get diagnostics n = row_count; if n <> 1 then raise exception 'decision: % rows', n; end if;

insert into public.tool_adoptions (tool_id, workspace_id, extent, version, adopted_on, notes) values (
  (select id from public.tools where name = 'dequelabs/axe-core'),
  (select id from public.workspaces where name = 'research_lab'),
  'full', '4.14.1', '2026-12-04',
  'Dependencia de desarrollo fija (axe-core 4.14.1, sin @axe-core/puppeteer). La e2e inyecta axe.source y analiza cada pantalla que captura (escritorio, móvil, oscuro e impresión) con las etiquetas de WCAG 2.2 AA; falla al final si hay infracciones (e2e/smoke.mjs, a11y). El objetivo está en docs/design/DESIGN.md, «Accessibility».'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'adoption: % rows', n; end if;

-- Final check
if (select count(*) from public.v_tool_inventory where tool_name = 'dequelabs/axe-core') <> 1 then
  raise exception 'inventory does not have the adoption';
end if;
