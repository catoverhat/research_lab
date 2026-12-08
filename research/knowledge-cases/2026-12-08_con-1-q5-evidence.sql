-- CON-1, question 5 («¿Se pueden borrar proyectos y corregir proveedores?»): the research that was pending, done
-- on 2026-12-08. Eight new statements: what the database already allows and blocks for projects and suppliers,
-- that «Archivado» already exists, why a key must not come back (it is cited), how Jira and GitHub archive and
-- delete, and NN/g on confirming. A third option (delete only an empty project, without freeing its key), which
-- becomes the recommendation. Run after 2026-12-07_con-1-ux.sql.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.knowledge_statements (question_id, position, statement, basis, source_title, source_url, source_date, evidence, noted_on)
select q.id, v.position, v.statement, v.basis, v.source_title, v.source_url, v.source_date, v.evidence, '2026-12-08'
from (values
  (4, 'La base ya deja al dueño borrar un proyecto (permiso y política de borrado, como en las demás tablas); solo falta el botón. Borrarlo arrastra sus recetas (y con ellas sus experimentos), hipótesis, hallazgos e informes; deja sin proyecto sus fuentes y adjuntos; y se bloquea si tiene evaluaciones de herramientas o preguntas de conocimiento.',
   'read', 'Migraciones de Research Lab', null, null,
   'supabase/migrations/20261127015450_research_core.sql:251-266 y sus claves foráneas a research_projects; 20261203024223_tools_module.sql:44; 20261207203514_knowledge_module.sql:59'),
  (5, '«Archivado» ya es uno de los estados de un proyecto y se elige al editarlo; la lista lo muestra con los demás salvo que se filtre por estado.',
   'read', 'Código de Research Lab', null, null,
   'supabase/migrations/20261127015450_research_core.sql:15-16; src/core/projects/schema.ts:9; src/core/projects/project-fields.tsx:45; src/core/projects/data.ts:27'),
  (6, 'Un proveedor nace con el nombre que se teclea al añadir un precio (un error de dedo crea otro) y los formularios de precio y de captura sugieren todos. Su nombre es único por dueño: renombrar uno mal escrito funciona si el bueno no existe; si existe, habría que unirlos moviendo sus precios al bueno, y desde la pregunta 3 la base no deja cambiar un precio. Borrar un proveedor sí se puede: sus precios se quedan sin proveedor.',
   'read', 'Código de Research Lab', null, null,
   'supabase/migrations/20261127015450_research_core.sql:44-55 y :95; 20261127162447_domain_rules_in_database.sql:134; 20261208154447_void_product_prices.sql (guard_price_void y grant update (void_reason)); src/core/products/data.ts:59,87'),
  (7, 'La clave de un proyecto se cita en commits y conversaciones (Refs: ALI-1): si una clave borrada volviera a usarse, esas citas apuntarían a otro proyecto.',
   'read', 'CLAUDE.md del proyecto', null, null,
   'CLAUDE.md, «Reglas de datos» (la clave la asigna la base y se cita en commits y conversaciones) y «Commits» (pie Refs)'),
  (8, 'En Jira, borrar un proyecto libera sus claves para reutilizarlas; en cambio, al cambiar la clave de un proyecto la antigua queda reservada (no se puede crear otro con ella) y los enlaces antiguos siguen funcionando.',
   'read', 'Atlassian: Editing a project key (Jira Data Center 11.3)', 'https://confluence.atlassian.com/adminjiraserver/editing-a-project-key-938847080.html', 'Modificada el 07/10/2022',
   '«Notes for change management»'),
  (9, 'En Jira, un proyecto archivado sale de las listas, los buscadores y los selectores, sus incidencias quedan de solo lectura, sus datos se conservan y se puede restaurar; Atlassian recomienda archivar en vez de borrar si se puede necesitar más adelante, porque borrarlo de la papelera es irreversible.',
   'read', 'Atlassian: Archiving a project (Jira Data Center 10.1)', 'https://confluence.atlassian.com/adminjiraserver101/archiving-a-project-1455428704.html', 'Modificada el 27/10/2025',
   'Página de archivado; y «Delete a project» de Jira Service Management Cloud (modificada el 17/11/2021): «we recommend that you either archive projects or hide projects instead»'),
  (10, 'GitHub Projects ofrece las dos cosas: archivar un elemento lo quita de las vistas conservando su contexto y se restaura desde «Archived items»; borrarlo lo quita del proyecto del todo.',
   'read', 'GitHub Docs: Archiving items from your project', 'https://docs.github.com/en/issues/planning-and-tracking-with-projects/managing-items-in-your-project/archiving-items-from-your-project', 'Sin fecha en la página',
   'Introducción, «Archiving items», «Restoring archived items» y «Deleting items»'),
  (11, 'Antes de una acción grave o irreversible, un diálogo de confirmación concreto (no «¿Seguro?»); para las muy peligrosas, pedir algo fuera de lo normal, como escribir una palabra. Nunca para acciones rutinarias, y aun así conviene ofrecer deshacer.',
   'read', 'NN/g: Confirmation Dialogs Can Prevent User Errors — If Not Overused', 'https://www.nngroup.com/articles/confirmation-dialog/', '18/02/2018, revisado el 07/08/2026',
   'Pautas del artículo (Jakob Nielsen)')
) as v(position, statement, basis, source_title, source_url, source_date, evidence)
join public.knowledge_questions q on q.position = 5
  and q.project_id = (select id from public.research_projects where key = 'CON-1');
get diagnostics n = row_count; if n <> 8 then raise exception 'statements: % rows', n; end if;

update public.knowledge_options o
set how = v.how, pros = v.pros, cons = v.cons
from (values
  (1, 'Un proyecto que ya no se usa se archiva (el estado ya existe: afirmación 5) y no se borra nunca; una pantalla de proveedores permite renombrarlos y borrar los que no tienen precios',
      'Respeta «lo normal es archivarlo» y la clave nunca cambia, como recomienda Atlassian (afirmación 9). Casi sin código para los proyectos',
      'Un proyecto creado por error (con el tipo equivocado, que no se puede cambiar) se queda para siempre, aunque esté archivado'),
  (2, 'Se puede borrar un proyecto sin datos (sin recetas, experimentos, evaluaciones ni preguntas), y además la pantalla de proveedores',
      'Deshace un error al crear',
      'La clave se calcula como la mayor más uno: si se borra el último, su clave vuelve a usarse y las citas antiguas apuntarían a otro proyecto (afirmaciones 3 y 7)')
) as v(position, how, pros, cons)
where o.position = v.position
  and o.question_id = (select q.id from public.knowledge_questions q
    join public.research_projects p on p.id = q.project_id where p.key = 'CON-1' and q.position = 5);
get diagnostics n = row_count; if n <> 2 then raise exception 'options: % rows', n; end if;

insert into public.knowledge_options (question_id, position, label, how, pros, cons)
select q.id, 3, 'Borrar vacíos sin liberar la clave',
  'Se puede borrar un proyecto sin datos, y la base lo impide si tiene alguno; el número de clave no retrocede nunca, así que la clave borrada no se reutiliza. Archivar sigue siendo lo normal para un proyecto que ya no se usa. Además, la pantalla de proveedores',
  'Deshace un error al crear sin que una clave vuelva a usarse: es lo que hace Jira con una clave cambiada (afirmación 8), y las citas antiguas no apuntan a otro proyecto (afirmación 7)',
  'Una migración: la regla «solo vacío» y que el número no retroceda. Queda un hueco en la numeración (si se borra ALI-2, el siguiente es ALI-3)'
from public.knowledge_questions q
where q.position = 5 and q.project_id = (select id from public.research_projects where key = 'CON-1');
get diagnostics n = row_count; if n <> 1 then raise exception 'option 3: % rows', n; end if;

update public.knowledge_questions q
set context = 'Un proyecto no se puede borrar desde la app: uno creado por error queda para siempre y gasta su clave. Un proveedor mal escrito queda como sugerencia en todos los formularios, y no hay pantalla de proveedores (UX-021). En la auditoría hubo que borrarlos por SQL. Lo que faltaba investigar (qué deja y qué bloquea la base, qué hacen Jira y GitHub, y qué choca con la pregunta 3) está en las afirmaciones 4 a 11.',
    recommendation = 'Borrar solo un proyecto vacío y sin liberar su clave (opción 3): deshace un error al crear sin que una clave citada pase a otro proyecto (afirmaciones 7 y 8); archivar, que ya existe, sigue siendo lo normal (afirmación 9). Borrar pide una confirmación concreta (afirmación 11). Para los proveedores, una pantalla para renombrar y borrar los que no tienen precios; unir dos choca con la regla de la pregunta 3 (afirmación 6) y hay que decidirlo aparte.',
    recommended_option_id = (select o.id from public.knowledge_options o where o.question_id = q.id and o.position = 3)
where q.position = 5 and q.project_id = (select id from public.research_projects where key = 'CON-1')
  and q.decision is null;
get diagnostics n = row_count; if n <> 1 then raise exception 'question: % rows', n; end if;

if (select statements from public.v_knowledge_questions
    where position = 5 and project_id = (select id from public.research_projects where key = 'CON-1')) <> 11 then
  raise exception 'question 5 should have 11 statements';
end if;
