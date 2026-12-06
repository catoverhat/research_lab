-- Impeccable's detector compared with the detectors research_lab already runs (axe-core in the
-- e2e, Biome), and what its 46 findings turned out to be once fixed and reviewed (2026-12-06).
-- A finding of the research_lab evaluation of pbakaus/impeccable, in project HER-1.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.findings (project_id, statement, evidence_level, tool_evaluation_id) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  'El detector de Impeccable 4.13.3 no sustituye a axe-core ni a Biome: los complementa. De sus 62 reglas, solo el contraste (low-contrast, gray-on-color) y marquee coinciden con las 70 reglas de WCAG 2.2 AA que axe-core 4.14.1 pasa en cada captura de la e2e; no tiene las de nombres, etiquetas, ARIA, idioma ni tamaño de los objetivos. Con Biome no coincide en nada: en el código fuente solo busca patrones de texto. En las mismas 9 pantallas, axe no dio infracciones y el detector dio 46, todas fuera de WCAG. 28 eran reales y se corrigieron (16 líneas de más de 80 caracteres, 10 palabras solas en la última línea, 2 avisos con borde dentro de una tarjeta). 18 eran falsos positivos: el marco de una tabla dentro de una tarjeta marca el área que se desplaza, y quitarlo hizo que una columna cortada pareciera un error (lo señaló ui-ux-reviewer), así que se restauró. Se puede eximir en el propio elemento con data-impeccable-ignore="nested-cards".',
  'confirmed',
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'pbakaus/impeccable')
     and workspace_id = (select id from public.workspaces where name = 'research_lab'))
);
get diagnostics n = row_count; if n <> 1 then raise exception 'finding: % rows', n; end if;

if (select count(*) from public.findings
    where tool_evaluation_id = (select id from public.tool_evaluations
                                where tool_id = (select id from public.tools where name = 'pbakaus/impeccable')
                                  and workspace_id = (select id from public.workspaces where name = 'research_lab'))) <> 2 then
  raise exception 'the evaluation should have 2 findings';
end if;
