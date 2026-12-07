-- Second evaluation of pbakaus/impeccable in HER-1 (2026-12-07), at a new revision and with another question:
-- whether its UX rubric (critique and harden) can be the base of the ux-auditor agent (docs/design/ux-audit.md,
-- option B, chosen by the user on 2026-12-07). Compared with the research_lab evaluation of 2026-12-06.
-- Nothing is installed: the proposal is to copy two reference files, adapted, with their attribution.
-- Run with research/run-as-owner.mjs (see its header). owner_id comes from auth.uid().
-- Each statement checks how many rows it wrote; any mismatch aborts all.

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, conditions, limitations, baseline_evaluation_id, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'pbakaus/impeccable'),
  (select id from public.workspaces where name = 'research_lab'),
  '¿Sirve su rúbrica de UX (critique y harden) como base del agente ux-auditor?',
  'completed', 'd94baf8aebc4a470f0e81cddcb0795d7bf4b76a8', '2026-12-07',
  'adopt_with_conditions',
  'Copiar, traducidas y adaptadas, la guía para puntuar las 10 heurísticas, la carga cognitiva y las personas de skill/reference/critique-rubric.md, y las listas de estados y casos límite de skill/reference/harden.md, fijadas a este commit. Atribución de Apache-2.0 en .claude/skills/NOTICE.md, con los cambios. Sin instalar la skill, sus hooks ni el CLI. La gravedad de cada hallazgo usa la escala de 0 a 4 de NN/g, no la P0-P3 de Impeccable, y la dirección visual la fija DESIGN.md, no su «Design Specificity Verdict».',
  'Solo se leyeron critique.md, critique-rubric.md, harden.md, audit.md, operate.md y el código que sube los informes (crates/account/src/critiques.rs). No se ejecutó nada. Frente a NN/g solo se compararon los nombres de las heurísticas y la escala de gravedad.',
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'pbakaus/impeccable')
     and workspace_id = (select id from public.workspaces where name = 'research_lab')
     and revision = '2c8eadfe116fd49e53ac8bc7e0b90495758335e5'),
  'El usuario eligió el 07/12/2026 ampliar ui-ux-reviewer y crear ux-auditor (A + B de docs/design/ux-audit.md), evaluando primero Impeccable y después las skills de Nielsen de la comunidad (2026-12-07_nielsen-community-skills.sql). Sin decisión todavía.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'pbakaus/impeccable')
     and revision = 'd94baf8aebc4a470f0e81cddcb0795d7bf4b76a8'),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'Apache-2.0: permite copiar y adaptar los textos si se incluye la licencia, se avisa de los cambios y se conserva la atribución. El NOTICE.md no atribuye critique-rubric.md ni harden.md a terceros: solo las referencias de iOS y Android, dos fuentes y las reglas de consentimiento de la extensión.',
   'LICENSE; NOTICE.md'),
  ('maintenance', 'favorable', 'read',
   '1827 commits en los últimos 30 días y 19 desde la revisión evaluada el 06/12/2026. Cambia tan rápido que la copia queda fijada a un commit y se actualiza a mano, como las skills de Vercel.',
   'git log --since=2026-11-07 --oneline | wc -l; git log 2c8eadf..d94baf8 --oneline | wc -l'),
  ('footprint', 'favorable', 'read',
   'Dos archivos de texto: critique-rubric.md (496 líneas) y harden.md (362), frente al paquete entero (45 referencias, el CLI y su motor en Rust).',
   'skill/reference/critique-rubric.md; skill/reference/harden.md'),
  ('security', 'favorable', 'read',
   'Copiar texto no ejecuta nada: ni el CLI, ni el motor, ni los hooks ni la autorización previa de Bash(npx impeccable *) que hicieron desfavorable la instalación el 06/12/2026.',
   'skill/SKILL.src.md:7-9; plugin/hooks/hooks.json'),
  ('privacy', 'favorable', 'read',
   'Instalado, critique guarda cada informe en .impeccable/critique/ (audit también guarda el suyo) y solo lo sube a su servicio con sesión iniciada (Impeccable Pro), fuera de la CI y sin DO_NOT_TRACK. Copiando la rúbrica no se ejecuta el CLI, así que no sale nada.',
   'crates/account/src/critiques.rs:245-266; skill/reference/critique.md:247-283'),
  ('cost', 'favorable', 'inferred',
   'La rúbrica solo se carga cuando se lanza ux-auditor, al cerrar una fase o un módulo; no en cada tarea de interfaz, como haría la skill.',
   null),
  ('overlap', 'favorable', 'observed',
   'Corrige la comprobación del 06/12/2026: ui-ux-reviewer y web-design-guidelines no cubren lo de critique. Revisan reglas sobre el diff y capturas ya cargadas; ninguno puntúa heurísticas ni mira los estados entre la acción y la respuesta, y su única línea sobre la carga pide que no haya saltos de diseño. Se solapa con las skills de Nielsen de la comunidad, evaluadas el mismo día.',
   '.claude/agents/ui-ux-reviewer.md:44; docs/design/ux-audit.md («Qué revisa hoy cada pieza»)'),
  ('fit', 'favorable', 'read',
   'Los nombres de las 10 heurísticas coinciden con los de NN/g. La guía dice, por heurística, qué mirar y qué vale cada nota de 0 a 4; la H1 pide indicadores de carga, confirmar guardar, enviar y borrar, y validación en línea, justo lo que falta aquí. harden lista los estados vacío, de carga, de error y de permisos. Hay que adaptar dos cosas: la nota por heurística y la gravedad P0-P3 son suyas (la de NN/g es de 0 a 4 por problema), y su veredicto de especificidad empuja una dirección visual que aquí fija DESIGN.md.',
   'skill/reference/critique-rubric.md:112-138; skill/reference/harden.md:199-243; skill/reference/critique.md:60-77, 365-374; nngroup.com/articles/ten-usability-heuristics; nngroup.com/articles/how-to-rate-the-severity-of-usability-problems')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'pbakaus/impeccable'
      and revision = 'd94baf8aebc4a470f0e81cddcb0795d7bf4b76a8') is distinct from array[8, 8, 0, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
if (select baseline_evaluation_id is null from public.tool_evaluations
    where revision = 'd94baf8aebc4a470f0e81cddcb0795d7bf4b76a8') then
  raise exception 'the baseline (2026-12-06) was not found';
end if;
