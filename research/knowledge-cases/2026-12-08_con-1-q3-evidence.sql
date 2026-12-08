-- CON-1, question 3 («¿Cómo se corrige un precio mal tecleado?»): the research that was pending, done on
-- 2026-12-08. Statement 4 (SC 3.3.4) now cites the W3C Understanding page itself (it came from a summary and its
-- evidence was a write-up that no longer exists); six new statements: what the database allows, where prices reach
-- the costs, Fowler's adjustment patterns, NN/g on undo and on slips, and how the project already corrects errors.
-- The context, the options and the recommendation updated to match. Run after 2026-12-07_con-1-ux.sql.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

update public.knowledge_statements s
set statement = 'Lo que modifica o borra datos de la persona guardados en un sistema debe poder revertirse, comprobarse (con ocasión de corregir) o confirmarse antes de terminar (SC 3.3.4 Error Prevention, nivel AA). No pide confirmar cada guardado.',
    source_title = 'W3C: Understanding SC 3.3.4 Error Prevention (Legal, Financial, Data)',
    source_url = 'https://www.w3.org/WAI/WCAG22/Understanding/error-prevention-legal-financial-data.html',
    source_date = 'Actualizado el 16/09/2025',
    evidence = 'Success Criterion e Intent',
    noted_on = '2026-12-08'
where s.position = 4 and s.question_id = (select q.id from public.knowledge_questions q
  join public.research_projects p on p.id = q.project_id where p.key = 'CON-1' and q.position = 3);
get diagnostics n = row_count; if n <> 1 then raise exception 'statement 4: % rows', n; end if;

insert into public.knowledge_statements (question_id, position, statement, basis, source_title, source_url, source_date, evidence, noted_on)
select q.id, v.position, v.statement, v.basis, v.source_title, v.source_url, v.source_date, v.evidence, '2026-12-08'
from (values
  (5, 'La base concede también update sobre product_prices, con las mismas políticas de dueño que el resto de tablas: un precio se puede cambiar, no solo borrar, sin pasar por la app.',
   'read', 'Migración research_core', null, '27/11/2026',
   'supabase/migrations/20261127015450_research_core.sql:240-262'),
  (6, 'Todos los costes leen los precios a través de v_price_history (el último por producto en v_product_unit_cost, y de ahí las recetas); el resumen de experimentos lee product_prices directamente para el precio de su fecha. Anular un precio obliga a filtrarlo en esos dos sitios; borrarlo, no.',
   'read', 'Migraciones research_core y experiment_baseline_and_sensory_stats', null, '27/11/2026',
   'supabase/migrations/20261127015450_research_core.sql:336-362; supabase/migrations/20261127222003_experiment_baseline_and_sensory_stats.sql:98'),
  (7, 'Para corregir una entrada inmutable, la Reversal Adjustment deja la equivocada marcada como ajustada y añade la anulación y la correcta (más filas); la Replacement Adjustment borra la equivocada y pone la correcta, y así destruye la historia del hecho. Cuál elegir depende de cómo quieren ver la información las personas.',
   'read', 'Martin Fowler: Reversal Adjustment y Replacement Adjustment', 'https://martinfowler.com/eaaDev/ReversalAdjustment.html', '02/01/2006 (borrador) y 29/12/2005',
   '«How it Works» y «When to Use It» de las dos páginas'),
  (8, 'Las personas eligen funciones por error y necesitan una salida de emergencia clara para dejar el estado no deseado: hay que permitir deshacer.',
   'read', 'NN/g: User Control and Freedom (Usability Heuristic #3)', 'https://www.nngroup.com/articles/user-control-and-freedom/', '29/11/2020',
   'Heurística citada al inicio y «Support Undo»'),
  (9, 'Un error al teclear es un desliz: no se puede impedir, pero se previene guiando a la persona (restricciones, sugerencias, buenos valores por defecto, formatos flexibles) y animándola a comprobar lo que escribió.',
   'read', 'NN/g: Preventing User Errors: Avoiding Unconscious Slips', 'https://www.nngroup.com/articles/slips/', '23/08/2015',
   '«Two Types of User Errors» y «General Guidelines for Preventing Slips»'),
  (10, 'El proyecto ya corrige errores de tres formas: un experimento realizado que se registró por error se borra; una receta probada no se cambia, se crea otra versión; una captura se descarta con su motivo.',
   'read', 'CLAUDE.md y docs/database-design.md del proyecto', null, null,
   'CLAUDE.md, «Reglas de datos»; docs/database-design.md, decisión 29')
) as v(position, statement, basis, source_title, source_url, source_date, evidence)
join public.knowledge_questions q on q.position = 3
  and q.project_id = (select id from public.research_projects where key = 'CON-1');
get diagnostics n = row_count; if n <> 6 then raise exception 'statements: % rows', n; end if;

update public.knowledge_questions
set context = 'Un precio no se edita ni se borra desde la app, entra en los costes de recetas y experimentos, y nada avisa antes de guardarlo (UX-014). La regla «los precios solo se añaden» vive en la app: la base deja borrar y cambiar precios (afirmaciones 2 y 5). Lo que faltaba investigar (qué cuesta cada opción en la base, cómo se corrige un registro inmutable y qué piden las guías) está en las afirmaciones 4 a 10.',
    recommendation = 'Anular con motivo, con la regla en la base (un precio no se cambia ni se borra: se anula), y además avisar antes si el precio se aleja mucho del último. Es la Reversal Adjustment para entradas inmutables (afirmación 7), hace reversible el guardado (SC 3.3.4) y da la salida de emergencia de NN/g (afirmación 8); el aviso previene el desliz (afirmación 9). Cuesta una migración que filtre las anuladas en dos sitios (afirmación 6).'
where position = 3 and project_id = (select id from public.research_projects where key = 'CON-1');
get diagnostics n = row_count; if n <> 1 then raise exception 'question: % rows', n; end if;

update public.knowledge_options o
set how = v.how, pros = v.pros, cons = v.cons
from (values
  (1, 'Una anulación marca el precio equivocado con su motivo y su fecha; deja de contar en los costes, el historial lo sigue mostrando como anulado y luego se añade el correcto',
      'Mantiene «los precios solo se añaden» y el rastro: es la Reversal Adjustment, pensada para entradas inmutables (afirmación 7). Hace reversible el guardado (SC 3.3.4)',
      'Una migración: la anulación, la regla en la base y filtrar las anuladas en v_price_history y en el resumen de experimentos (afirmación 6). Más filas en el historial'),
  (2, 'Permitir borrar un precio, con la confirmación de siempre (DeleteButton)',
      'Simple: la base ya lo permite y los costes se recalculan solos (afirmación 6). Es como se corrige un experimento registrado por error (afirmación 10)',
      'Rompe «los precios solo se añaden» y borra la historia: es la Replacement Adjustment (afirmación 7). Un coste cambia sin dejar rastro de por qué'),
  (3, 'Si el precio se aleja mucho del último del mismo producto, preguntar antes de guardarlo',
      'Previene el desliz en origen (afirmación 9) y cuenta como comprobar o confirmar (SC 3.3.4)',
      'No arregla el que ya se guardó. Hay que decidir cuánto es «mucho»')
) as v(position, how, pros, cons)
where o.position = v.position
  and o.question_id = (select q.id from public.knowledge_questions q
    join public.research_projects p on p.id = q.project_id where p.key = 'CON-1' and q.position = 3);
get diagnostics n = row_count; if n <> 3 then raise exception 'options: % rows', n; end if;

if (select statements from public.v_knowledge_questions
    where position = 3 and project_id = (select id from public.research_projects where key = 'CON-1')) <> 10 then
  raise exception 'question 3 should have 10 statements';
end if;
