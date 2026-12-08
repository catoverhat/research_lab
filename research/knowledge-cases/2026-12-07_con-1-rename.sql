-- CON-1 renamed (2026-12-07, asked by the user): research serves any of the user's projects, not just Research Lab
-- (docs/vision.md, principle 4), so the project is about the UX of a web app and Research Lab is its first case.
-- The key does not change. Run after 2026-12-07_con-1-ux.sql.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

update public.research_projects
set title = 'UX de apps web',
    objective = 'Decidir cómo debe comportarse la interfaz de una app web a partir de estándares de usabilidad, sus fuentes y la experiencia de uso, y comprobar si cada decisión funcionó al aplicarla. El primer caso es Research Lab: cada aplicación dice en qué proyecto se hizo.',
    scope = 'Las decisiones de UX: estados, formularios, errores, borrados, catas y revisores. No incluye el aspecto visual, que fija el DESIGN.md de cada proyecto.'
where key = 'CON-1' and module = 'knowledge' and title = 'UX de Research Lab';
get diagnostics n = row_count; if n <> 1 then raise exception 'project: % rows', n; end if;
