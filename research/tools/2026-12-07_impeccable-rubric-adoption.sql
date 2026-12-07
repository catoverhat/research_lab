-- Adoption of Impeccable's UX rubric in research_lab (2026-12-07), after its evaluation at d94baf8
-- (2026-12-07_impeccable-ux-rubric.sql, which must run first). Two reference files were translated and
-- adapted into docs/design/ux-rubric.md; nothing was installed. The detector's adoption (2026-12-06) is the
-- one active adoption of the tool in research_lab, so it gains the rubric instead of a second row.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

update public.tool_evaluations
set decision = 'adopt_with_conditions',
    decided_on = '2026-12-07',
    notes = notes || ' Decidido por el usuario el 07/12/2026: implementar los resultados obtenidos, para validarlos con el primer informe de ux-auditor y ver después si la rúbrica necesita más puntos de evaluación.'
where tool_id = (select id from public.tools where name = 'pbakaus/impeccable')
  and revision = 'd94baf8aebc4a470f0e81cddcb0795d7bf4b76a8';
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

update public.tool_adoptions
set notes = notes || ' Desde el 07/12/2026, también la rúbrica de UX: critique-rubric.md y harden.md del commit d94baf8, traducidas y adaptadas en docs/design/ux-rubric.md (atribución en .claude/skills/NOTICE.md). La usan ux-auditor, entera, y ui-ux-reviewer, sus estados.'
where tool_id = (select id from public.tools where name = 'pbakaus/impeccable')
  and workspace_id = (select id from public.workspaces where name = 'research_lab')
  and removed_on is null;
get diagnostics n = row_count; if n <> 1 then raise exception 'adoption: % rows', n; end if;
