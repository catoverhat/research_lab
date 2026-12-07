-- Evaluations of four community skills for Nielsen's heuristic evaluation (2026-12-07), in project HER-1:
-- whether one can be the base of the ux-auditor agent (docs/design/ux-audit.md, option B), after
-- pbakaus/impeccable (2026-12-07_impeccable-ux-rubric.sql, which must run first). Nothing is installed.
-- Screened out on 2026-12-07, from the GitHub API: glebis/claude-skills/nielsen-heuristics (its SKILL.md
-- only says it moved to glebis/humane-agentic-design), RoleModel/rolemodel-skills and yanacuti1121/Yana-AI (moved),
-- michelemarri/ux-tools (not found), popey/claude-code-skills (0 stars), geekatron/jerry (no license),
-- and jeffreytse/grimoire (45 stars). Not read, so not recorded: ghaida/intent (its evaluate skill, CC0, 291 stars).
-- Run with research/run-as-owner.mjs (see its header). owner_id comes from auth.uid().
-- Each statement checks how many rows it wrote; any mismatch aborts all.

insert into public.tools (name, kind, repo_url, license, maintainer, notes) values
  ('Owl-Listener/designer-skills/heuristic-evaluation', 'skill',
   'https://github.com/Owl-Listener/designer-skills', 'MIT', 'Owl-Listener',
   'Skill de 41 líneas, parte de un paquete de 371 archivos para diseñadores: las 10 heurísticas resumidas, un proceso de 7 pasos y la escala de gravedad de 0 a 4.'),
  ('wondelai/skills/ux-heuristics', 'skill',
   'https://github.com/wondelai/skills', 'MIT', 'wondelai',
   'Skill de 241 líneas y 6 referencias (unos 67 KB): principios de Krug, las 10 heurísticas con buenas prácticas, violaciones y su arreglo, escala de gravedad de 0 a 4, patrones oscuros, conflictos entre heurísticas y una lista de WCAG.'),
  ('dembrandt/dembrandt-skills/nielsen-usability-heuristics', 'skill',
   'https://github.com/dembrandt/dembrandt-skills', 'MIT', 'dembrandt',
   'Skill de 226 líneas: las 10 heurísticas como lista de comprobación para diseñar y revisar. Declara que se cargue por rutas (.tsx, .jsx, .vue, .svelte) y por frases.'),
  ('mastepanoski/claude-skills/nielsen-heuristics-audit', 'skill',
   'https://github.com/mastepanoski/claude-skills', 'MIT', 'mastepanoski',
   'Skill de 207 líneas y 2 referencias: una auditoría en 4 pasos con tiempos para una persona, las 10 heurísticas, gravedad de 0 a 4 y plantilla de informe.');
get diagnostics n = row_count; if n <> 4 then raise exception 'tools: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on, recommendation, limitations, notes
)
select
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = v.tool),
  (select id from public.workspaces where name = 'research_lab'),
  '¿Sirve como base del agente ux-auditor?',
  'completed', v.revision, '2026-12-07', 'reject',
  'Solo se leyeron el SKILL.md y, en wondelai y mastepanoski, la referencia de las heurísticas. No se ejecutó ni se instaló nada.',
  v.notes
from (values
  ('Owl-Listener/designer-skills/heuristic-evaluation', '42241ae6e1f74a536a731923b4ea3ec24a3a6a43',
   'Demasiado escueta: todo lo que trae está, más desarrollado, en la rúbrica de Impeccable.'),
  ('wondelai/skills/ux-heuristics', '436074a61568d7805e94607bdedec4a73784a6da',
   'La mejor de las cuatro. No se elige porque repite la rúbrica de Impeccable, que además trae los estados (harden); queda como segunda fuente si a esa le falta algo.'),
  ('dembrandt/dembrandt-skills/nielsen-usability-heuristics', '6e0a27dc3ca9f5780adfc4b4e87e808bd60e32f1',
   'Es una guía para diseñar, no un método para auditar.'),
  ('mastepanoski/claude-skills/nielsen-heuristics-audit', 'ac3023830834f9c7c181649f31fbfd48c91837d3',
   'Pensada para que la siga una persona, y sin cambios en el último mes.')
) as v(tool, revision, notes);
get diagnostics n = row_count; if n <> 4 then raise exception 'evaluations: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence, related_tool_id)
select
  (select e.id from public.tool_evaluations e
   join public.tools t on t.id = e.tool_id
   where t.name = v.tool and e.evaluated_on = '2026-12-07'),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence,
  (select id from public.tools where name = v.related)
from (values
  -- Owl-Listener/designer-skills/heuristic-evaluation
  ('Owl-Listener/designer-skills/heuristic-evaluation', 'license', 'favorable', 'read',
   'MIT.', 'api.github.com (license: MIT)', null),
  ('Owl-Listener/designer-skills/heuristic-evaluation', 'maintenance', 'unfavorable', 'read',
   'Un commit en los últimos 30 días (último push el 30/11/2026); 6 personas y 62 commits de Owl-Listener. 3628 estrellas.',
   'api.github.com/repos/Owl-Listener/designer-skills (commits desde el 07/11/2026, contributors)', null),
  ('Owl-Listener/designer-skills/heuristic-evaluation', 'footprint', 'favorable', 'read',
   'Un archivo de 41 líneas.', 'prototyping-testing/skills/heuristic-evaluation/SKILL.md', null),
  ('Owl-Listener/designer-skills/heuristic-evaluation', 'security', 'favorable', 'read',
   'Solo texto: ni scripts ni herramientas autorizadas.', 'prototyping-testing/skills/heuristic-evaluation/SKILL.md', null),
  ('Owl-Listener/designer-skills/heuristic-evaluation', 'privacy', 'favorable', 'read',
   'No llama a ningún servicio.', 'prototyping-testing/skills/heuristic-evaluation/SKILL.md', null),
  ('Owl-Listener/designer-skills/heuristic-evaluation', 'cost', 'favorable', 'read',
   'Pequeña, y se carga por su descripción, solo para evaluaciones heurísticas.', 'prototyping-testing/skills/heuristic-evaluation/SKILL.md:3', null),
  ('Owl-Listener/designer-skills/heuristic-evaluation', 'overlap', 'unfavorable', 'observed',
   'Todo lo que trae está, más desarrollado, en la rúbrica de Impeccable.',
   'skill/reference/critique-rubric.md (Impeccable d94baf8)', 'pbakaus/impeccable'),
  ('Owl-Listener/designer-skills/heuristic-evaluation', 'fit', 'unfavorable', 'read',
   'Demasiado escueta para un auditor: una línea por heurística, con nombres abreviados («Match real world», «Error recovery»), sin criterios para puntuar ni estados. La escala de gravedad sí es la de NN/g.',
   'prototyping-testing/skills/heuristic-evaluation/SKILL.md:9-19, 30-35', null),
  -- wondelai/skills/ux-heuristics
  ('wondelai/skills/ux-heuristics', 'license', 'favorable', 'read',
   'MIT, también en su cabecera.', 'api.github.com (license: MIT); ux-heuristics/SKILL.md:4', null),
  ('wondelai/skills/ux-heuristics', 'maintenance', 'favorable', 'read',
   '6 commits en los últimos 30 días (último push el 30/11/2026), 3 personas; versión 1.6.0. 3104 estrellas.',
   'ux-heuristics/SKILL.md:8; api.github.com/repos/wondelai/skills', null),
  ('wondelai/skills/ux-heuristics', 'footprint', 'favorable', 'read',
   'SKILL.md de 241 líneas y 6 referencias (unos 67 KB) que se cargan cuando hacen falta.', 'ux-heuristics/references/', null),
  ('wondelai/skills/ux-heuristics', 'security', 'favorable', 'read',
   'Solo texto, sin scripts.', 'ux-heuristics/', null),
  ('wondelai/skills/ux-heuristics', 'privacy', 'favorable', 'read',
   'No llama a ningún servicio. Los enlaces de lecturas a Amazon llevan código de afiliado.',
   'ux-heuristics/SKILL.md:233-234', null),
  ('wondelai/skills/ux-heuristics', 'cost', 'unfavorable', 'read',
   'Se activa sola con muchas frases («users are confused», «form usability», «is this easy to use») y en cualquier revisión de diseño.',
   'ux-heuristics/SKILL.md:3', null),
  ('wondelai/skills/ux-heuristics', 'overlap', 'unfavorable', 'observed',
   'En Nielsen cubre lo mismo que la rúbrica de Impeccable, sin los estados de harden. Añade Krug y patrones oscuros, poco útiles en una herramienta personal, y una lista de WCAG que ya pasan axe-core y ui-ux-reviewer.',
   'ux-heuristics/SKILL.md:22-116, 214-219; references/wcag-checklist.md', 'pbakaus/impeccable'),
  ('wondelai/skills/ux-heuristics', 'fit', 'favorable', 'read',
   'La mejor de las cuatro: los nombres coinciden con los de NN/g, la gravedad es la escala de 0 a 4 de NN/g con frecuencia, impacto y persistencia, y cada heurística trae buenas prácticas, violaciones típicas y su arreglo. Un descuido: su ejemplo «Minor (1)» choca con su propia escala, donde 1 es cosmético y 2 menor.',
   'ux-heuristics/SKILL.md:117-163; references/nielsen-heuristics.md:19-49', null),
  -- dembrandt/dembrandt-skills/nielsen-usability-heuristics
  ('dembrandt/dembrandt-skills/nielsen-usability-heuristics', 'license', 'favorable', 'read',
   'MIT.', 'api.github.com (license: MIT)', null),
  ('dembrandt/dembrandt-skills/nielsen-usability-heuristics', 'maintenance', 'favorable', 'read',
   '44 commits en los últimos 30 días (último push el 07/12/2026), todos de una sola persona (288 commits en total). 255 estrellas.',
   'api.github.com/repos/dembrandt/dembrandt-skills (commits desde el 07/11/2026, contributors)', null),
  ('dembrandt/dembrandt-skills/nielsen-usability-heuristics', 'footprint', 'favorable', 'read',
   'Un archivo de 226 líneas.', 'skills/nielsen-usability-heuristics/SKILL.md', null),
  ('dembrandt/dembrandt-skills/nielsen-usability-heuristics', 'security', 'favorable', 'read',
   'Solo texto, sin scripts.', 'skills/nielsen-usability-heuristics/SKILL.md', null),
  ('dembrandt/dembrandt-skills/nielsen-usability-heuristics', 'privacy', 'favorable', 'read',
   'No llama a ningún servicio.', 'skills/nielsen-usability-heuristics/SKILL.md', null),
  ('dembrandt/dembrandt-skills/nielsen-usability-heuristics', 'cost', 'unfavorable', 'read',
   'Declara que se cargue con cualquier .tsx, .jsx, .vue o .svelte y con frases como «error message» o «user feedback», en los agentes que leen esos campos.',
   'skills/nielsen-usability-heuristics/SKILL.md:8-33', null),
  ('dembrandt/dembrandt-skills/nielsen-usability-heuristics', 'overlap', 'unfavorable', 'observed',
   'Lo que trae sobre cada heurística está en la rúbrica de Impeccable, que además da cómo puntuarla.',
   'skill/reference/critique-rubric.md (Impeccable d94baf8)', 'pbakaus/impeccable'),
  ('dembrandt/dembrandt-skills/nielsen-usability-heuristics', 'fit', 'unfavorable', 'read',
   'Es una guía para diseñar, no un método para auditar: no tiene escala para puntuar ni gravedad. Los nombres de las heurísticas son los de NN/g.',
   'skills/nielsen-usability-heuristics/SKILL.md:46-226', null),
  -- mastepanoski/claude-skills/nielsen-heuristics-audit
  ('mastepanoski/claude-skills/nielsen-heuristics-audit', 'license', 'favorable', 'read',
   'MIT.', 'api.github.com (license: MIT)', null),
  ('mastepanoski/claude-skills/nielsen-heuristics-audit', 'maintenance', 'unfavorable', 'read',
   'Ningún commit en los últimos 30 días (último push el 29/10/2026), 2 personas; versión 1.0, «Initial release». 75 estrellas.',
   'skills/nielsen-heuristics-audit/SKILL.md:201-203; api.github.com/repos/mastepanoski/claude-skills', null),
  ('mastepanoski/claude-skills/nielsen-heuristics-audit', 'footprint', 'favorable', 'read',
   'SKILL.md de 207 líneas y 2 referencias (unos 9 KB).', 'skills/nielsen-heuristics-audit/', null),
  ('mastepanoski/claude-skills/nielsen-heuristics-audit', 'security', 'favorable', 'read',
   'Solo texto, y trata como no fiable lo que lee de las URL que se le dan.', 'skills/nielsen-heuristics-audit/SKILL.md:54-60', null),
  ('mastepanoski/claude-skills/nielsen-heuristics-audit', 'privacy', 'favorable', 'read',
   'No llama a ningún servicio por sí misma.', 'skills/nielsen-heuristics-audit/SKILL.md', null),
  ('mastepanoski/claude-skills/nielsen-heuristics-audit', 'cost', 'favorable', 'read',
   'Se carga por su descripción, solo para auditorías de usabilidad.', 'skills/nielsen-heuristics-audit/SKILL.md:3', null),
  ('mastepanoski/claude-skills/nielsen-heuristics-audit', 'overlap', 'unfavorable', 'observed',
   'Lo que trae sobre cada heurística está en la rúbrica de Impeccable, que además da cómo puntuarla.',
   'skill/reference/critique-rubric.md (Impeccable d94baf8)', 'pbakaus/impeccable'),
  ('mastepanoski/claude-skills/nielsen-heuristics-audit', 'fit', 'unfavorable', 'read',
   'Pensada para que la siga una persona: pasos con minutos («10-15 minutes»), entradas que hay que darle (descripción, capturas, flujos) y nada sobre recorrer la app ni mirar sus estados. Los nombres y la gravedad de 0 a 4 sí son los de NN/g.',
   'skills/nielsen-heuristics-audit/SKILL.md:26-53, 74-126, 137-147', null)
) as v(tool, criterion, result, basis, statement, evidence, related);
get diagnostics n = row_count; if n <> 32 then raise exception 'checks: % rows', n; end if;

-- Final check: one summary per tool
if exists (
  select 1
  from (values
    ('Owl-Listener/designer-skills/heuristic-evaluation', array[8, 5, 3, 0, 0, 0]),
    ('wondelai/skills/ux-heuristics', array[8, 6, 2, 0, 0, 0]),
    ('dembrandt/dembrandt-skills/nielsen-usability-heuristics', array[8, 5, 3, 0, 0, 0]),
    ('mastepanoski/claude-skills/nielsen-heuristics-audit', array[8, 5, 3, 0, 0, 0])
  ) as x(tool, expected)
  where (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
         from public.v_tool_evaluation_summary where tool_name = x.tool) is distinct from x.expected
) then
  raise exception 'a summary does not match';
end if;
