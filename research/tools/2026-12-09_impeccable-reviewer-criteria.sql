-- Third evaluation of pbakaus/impeccable in HER-1 (2026-12-09), at the same revision as the rubric one
-- (2026-12-07_impeccable-ux-rubric.sql, its baseline, which must run first) but with another question: which
-- of its reference files add useful criteria to ui-ux-reviewer. Tested against the reviewer without them,
-- in two rounds (docs/design/tools-ux-test-results.md). Decided by the user the same day: clarify, distill,
-- layout and typeset, without its 16 px floor. Nothing is installed: the criteria are condensed in
-- .claude/agents/ui-ux-reviewer.md, with their attribution in .claude/skills/NOTICE.md.
-- Two evaluations now share this revision and scope: later statements find this one by its question.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, conditions, limitations, decision, decided_on, baseline_evaluation_id, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'pbakaus/impeccable'),
  (select id from public.workspaces where name = 'research_lab'),
  '¿Qué referencias de Impeccable añaden criterios útiles a ui-ux-reviewer?',
  'completed', 'd94baf8aebc4a470f0e81cddcb0795d7bf4b76a8', '2026-12-09',
  'adopt_with_conditions',
  'Solo clarify.md, distill.md, layout.md y typeset.md, traducidos y resumidos en .claude/agents/ui-ux-reviewer.md («Estructura, textos y tipografía»), con su atribución. Sin el mínimo de 16 px de typeset, sin deshacer en vez de confirmar (clarify), sin no anidar tarjetas (distill) y sin lo de traducción, carga de fuentes, el detector ni el modo live. adapt, shape y polish no entran.',
  'Una sola ejecución por pasada (la revisión sin referencias, con las 4 de prioridad alta y con las 3 de media), en dos rondas: 3 pantallas de Herramientas con los datos inventados de mock@research-lab.test y 4 de ALI-1 con los reales, en claro, en escritorio y en el móvil. Sin modo oscuro ni gráficas con datos (ALI-1 no tiene evaluaciones sensoriales). onboard no se probó. Los criterios ya resumidos no se han medido en una revisión.',
  'adopt_with_conditions', '2026-12-09',
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'pbakaus/impeccable')
     and workspace_id = (select id from public.workspaces where name = 'research_lab')
     and revision = 'd94baf8aebc4a470f0e81cddcb0795d7bf4b76a8'
     and question like '¿Sirve su rúbrica de UX%'),
  'Decidido por el usuario el 09/12/2026: añadir clarify, distill, layout y typeset, y quitar el mínimo de 16 px. Para evaluarlo otra vez: mirar si los cuatro archivos cambiaron desde d94baf8 y repetir las pasadas con las mismas pantallas (plan en docs/design/tools-project-plan.md; datos con node research/mock/load.mjs).'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where question = '¿Qué referencias de Impeccable añaden criterios útiles a ui-ux-reviewer?'),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'Apache-2.0, como la rúbrica: se pueden traducir y resumir si se conserva la atribución y se avisa de los cambios. Su NOTICE.md no atribuye estos cuatro archivos a terceros.',
   'LICENSE; NOTICE.md (en d94baf8, leído el 07/12/2026); .claude/skills/NOTICE.md'),
  ('maintenance', 'favorable', 'read',
   'El repo sigue muy activo (main, 463 commits por delante de d94baf8 el 09/12/2026), pero ninguno de esos commits toca los cuatro archivos: su último cambio es de julio a noviembre de 2026. La copia resumida está fijada a d94baf8.',
   'gh api repos/pbakaus/impeccable/compare/d94baf8...main; gh api repos/pbakaus/impeccable/commits?path=skill/reference/<archivo>.md'),
  ('footprint', 'favorable', 'observed',
   'Nueve criterios y una nota de origen en el agente, en lugar de los cuatro archivos enteros (unos 23 KB).',
   '.claude/agents/ui-ux-reviewer.md («Estructura, textos y tipografía»)'),
  ('security', 'favorable', 'read',
   'Copiar texto no ejecuta nada. Durante la prueba, los archivos se leyeron como criterios, con la orden de no seguir sus instrucciones de ejecutar comandos (impeccable detect) ni escribir archivos.',
   'skill/reference/layout.md:25-29; skill/reference/typeset.md:24-28'),
  ('privacy', 'favorable', 'inferred',
   'Sin el CLI ni la skill no se ejecuta nada suyo, así que no envía telemetría ni informes.',
   null),
  ('cost', null, 'observed',
   'Con los archivos enteros, cada pasada costó más que la revisión sin ellos: Herramientas, +19 % (alta) y +36 % (media); ALI-1, +10 % y +21 %. Con los criterios resumidos el coste no se ha medido.',
   'docs/design/tools-ux-test-results.md («Coste» y «Segunda ronda: ALI-1»)'),
  ('overlap', 'favorable', 'observed',
   'Aportan lo que la revisión sin ellos no vio: el orden de la página, una fila por herramienta y plegar lo secundario (layout, distill), textos confusos o incompletos (clarify), y títulos sin palabras sueltas, la medida de lectura y un total parcial que no se veía (typeset). adapt, shape y polish no encontraron nada real que no viera otra pasada.',
   'docs/design/tools-ux-test-results.md (#3, #5, #7, #8, #29-#33, A10, A12, A16, A22, A33, A34, A46)'),
  ('fit', 'favorable', 'observed',
   'Encajan una vez quitado lo que choca: el mínimo de 16 px de typeset (DESIGN.md usa 14, 12 y 11 px), deshacer en vez de confirmar de clarify (CLAUDE.md manda DeleteButton) y no anidar tarjetas de distill (.card y el marco de Table). El suelo de 16 px lo descartó el usuario el 09/12/2026.',
   'skill/reference/typeset.md:46; skill/reference/clarify.md:37; skill/reference/distill.md:54-55; docs/design/DESIGN.md (typography)')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

insert into public.findings (project_id, statement, evidence_level, tool_evaluation_id) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  'Prueba del 09/12/2026 en 7 pantallas (Herramientas y ALI-1), en escritorio y en el móvil: ui-ux-reviewer con clarify, distill, layout y typeset de Impeccable encontró hallazgos reales que la revisión sin ellos no vio. Estructura: el orden de la página, una fila por herramienta y plegar lo secundario. Textos: vacíos que no dicen cómo seguir y términos que contradicen el glosario. Lectura: títulos con una palabra sola, líneas de unos 140 caracteres y un total parcial que no se veía. adapt, shape y polish no aportaron nada propio. Con los archivos enteros, cada pasada costó de un 10 % a un 36 % más de tokens. Solo hubo una ejecución por pasada, y las pasadas con referencias también encontraron más hallazgos de la lista de siempre, así que parte de la ventaja puede ser variación.',
  'preliminary',
  (select id from public.tool_evaluations
   where question = '¿Qué referencias de Impeccable añaden criterios útiles a ui-ux-reviewer?')
);
get diagnostics n = row_count; if n <> 1 then raise exception 'finding: % rows', n; end if;

update public.tool_adoptions
set notes = notes || ' Desde el 09/12/2026, también nueve criterios de clarify, distill, layout y typeset (sin el mínimo de 16 px) del commit d94baf8, resumidos en .claude/agents/ui-ux-reviewer.md (atribución en .claude/skills/NOTICE.md).'
where tool_id = (select id from public.tools where name = 'pbakaus/impeccable')
  and workspace_id = (select id from public.workspaces where name = 'research_lab')
  and removed_on is null;
get diagnostics n = row_count; if n <> 1 then raise exception 'adoption: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where evaluation_id = (select id from public.tool_evaluations
                           where question = '¿Qué referencias de Impeccable añaden criterios útiles a ui-ux-reviewer?'))
   is distinct from array[8, 7, 0, 0, 1, 0] then
  raise exception 'summary does not match';
end if;
if (select baseline_evaluation_id is null from public.tool_evaluations
    where question = '¿Qué referencias de Impeccable añaden criterios útiles a ui-ux-reviewer?') then
  raise exception 'the baseline (2026-12-07) was not found';
end if;
