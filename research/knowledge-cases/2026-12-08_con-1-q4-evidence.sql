-- CON-1, question 4 («¿Se valida con el navegador o con mensajes propios?»): the research that was pending, done
-- on 2026-12-08. Nine new statements: why GOV.UK turns browser validation off and how it writes messages, what
-- WCAG 2.2 says of native validation, Roselli's tests, MDN, NN/g, the project's forms, what Base UI's Form does,
-- and how an empty price would meet the price check. A third option (own messages before sending, with Base
-- UI's Form), which becomes the recommendation. Run after 2026-12-07_con-1-ux.sql.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.knowledge_statements (question_id, position, statement, basis, source_title, source_url, source_date, evidence, noted_on)
select q.id, v.position, v.statement, v.basis, v.source_title, v.source_url, v.source_date, v.evidence, '2026-12-08'
from (values
  (4, 'GOV.UK apaga la validación del navegador (novalidate en el formulario y sin required en los campos) porque el estilo, el sitio y el texto de sus mensajes no se pueden hacer coherentes con los suyos, que sabe accesibles; la del cliente es difícil de hacer fiable en todos los navegadores y la del servidor hace falta siempre. Valida al enviar: no al salir de un campo ni antes de terminar de escribir.',
   'read', 'GOV.UK Design System: Recover from validation errors', 'https://design-system.service.gov.uk/patterns/validation/', 'Sin fecha en la página',
   '«Turn off HTML5 validation», «Client side and server side validation» y «When to tell the user about validation errors»'),
  (5, 'Un mensaje de error explica qué falló y cómo arreglarlo, en lenguaje llano; evita lo genérico como «This field is required», y también «please», «sorry», «valid» e «invalid». Lo escrito se conserva tras un error.',
   'read', 'GOV.UK Design System: Error message', 'https://design-system.service.gov.uk/components/error-message/', 'Último cambio registrado: enero de 2024',
   'Introducción, «Be clear and concise», «Be specific» y «Recent changes»'),
  (6, 'La validación nativa del navegador cumple SC 3.3.1 (nivel A), pero según el navegador el mensaje puede no quedarse o no seguir a la página al desplazarla, no se amplía con el zoom, es genérico y, si hay varios errores, solo muestra el primero; hay que valorar si está soportada por la accesibilidad.',
   'read', 'W3C: Understanding SC 3.3.1 Error Identification', 'https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html', 'Actualizado el 02/11/2026',
   '«Intent», apartado «User agent native HTML form validation»'),
  (7, 'Con la validación por defecto, los lectores de pantalla anunciaban el campo como no válido nada más entrar y no decían qué formato pedía (2019, NVDA, JAWS y Narrador); la burbuja no se amplía con el zoom (2022: Firefox 99, y también Chromium y WebKit). Su conclusión: para cuando cambias el texto, el estilo y los estados, mejor escribir la tuya. El límite de 5 s de la burbuja en Chrome ya se corrigió (Chrome 120).',
   'read', 'Adrian Roselli: Avoid Default Field Validation', 'https://adrianroselli.com/2019/02/avoid-default-field-validation.html', 'Publicado el 20/02/2019, actualizado el 21/05/2026',
   'Cuerpo del artículo, notas de actualización de 2022 y su respuesta a un comentario del 21/05/2026'),
  (8, 'Cómo se ve la burbuja nativa depende del navegador, no hay forma estándar de darle estilo con CSS y su idioma es el del navegador, que puede no ser el de la página. La validación del cliente nunca sustituye a la del servidor.',
   'read', 'MDN: Client-side form validation', 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Form_validation', null,
   'Introducción, «What is form validation?» y «Implementing a customized error message»'),
  (9, 'El error va junto al campo; no se valida antes de que la persona termine con el campo; un resumen arriba nunca es la única señal del error.',
   'read', 'NN/g: 10 Design Guidelines for Reporting Errors in Forms', 'https://www.nngroup.com/articles/errors-forms-design-guidelines/', '03/02/2019, revisado el 12/12/2024',
   'Pautas 1, 3, 7 y 8'),
  (10, 'Los formularios de la app llevan 47 restricciones nativas en 17 archivos (required, min, maxLength y fechas) y ninguno usa noValidate. Cinco campos con min="0" piden más de 0 en el servidor (el tamaño del envase, la cantidad de un ingrediente en dos sitios, las raciones y el tamaño de la ración): el 0 pasa el navegador y lo rechaza el servidor. El precio sí coincide: 0 o más en el navegador, el esquema y la base.',
   'read', 'Código de Research Lab', null, '08/12/2026',
   'src/core/products/product-fields.tsx:50; src/modules/food/formulations/formulation-fields.tsx:37,46; src/app/(app)/projects/[projectId]/formulations/[formulationId]/page.tsx:197,273; src/shared/forms.ts:33-37; src/core/products/schema.ts:45'),
  (11, 'El Form de Base UI 1.9.0 (ya instalado) pinta el formulario con noValidate y, al enviar, valida cada campo con sus restricciones nativas, lleva el foco al primero que falla y no envía; Field.Error muestra un texto propio por tipo de fallo (match: vacío, fuera de rango, formato…) y los errores del servidor entran por errors, también desde useActionState. Valida al enviar y, después, al cambiar el valor.',
   'read', 'Base UI 1.9.0: Forms y Form (documentación y código del paquete)', 'https://base-ui.com/react/handbook/forms', null,
   'node_modules/@base-ui/react/form/Form.js:95-104; node_modules/@base-ui/react/field/error/FieldError.js:55-62; docs/react/handbook/forms.md, «Constraint validation», «Server-side validation» y «Displaying errors»'),
  (12, 'Sin validación antes de enviar, un precio vacío llegaría al aviso de salto como 0 y preguntaría si guardar algo «menos de la mitad» antes de que el servidor diga que falta; y sin conexión, un obligatorio vacío daría el aviso de que no hay red en vez de decir qué falta.',
   'inferred', 'Código de Research Lab', null, '08/12/2026',
   'src/core/products/price-form.tsx (Number(formData.get("price"))); src/core/products/price-check.test.ts («a free price is a jump»); src/shared/ui/form.tsx (NO_CONNECTION)')
) as v(position, statement, basis, source_title, source_url, source_date, evidence)
join public.knowledge_questions q on q.position = 4
  and q.project_id = (select id from public.research_projects where key = 'CON-1');
get diagnostics n = row_count; if n <> 9 then raise exception 'statements: % rows', n; end if;

update public.knowledge_options o
set how = v.how, pros = v.pros, cons = v.cons
from (values
  (1, 'novalidate en ActionForm: valida solo el servidor y el error sale junto a cada campo, como ya pasa; el aviso de salto de precio tiene que saltarse un precio vacío',
      'Un solo estilo e idioma, como GOV.UK (afirmación 4). Un cambio pequeño',
      'Hace falta enviar, y tener conexión, para ver un error: sin red, un obligatorio vacío da el aviso de conexión (afirmación 12)'),
  (2, 'Se queda la burbuja del navegador; los cinco min="0" pasan a pedir más de 0, como el esquema (afirmación 10)',
      'Avisa sin enviar y sin red. Casi sin código',
      'La burbuja va en el idioma y el estilo del navegador, no se amplía con el zoom y solo enseña el primer error (afirmaciones 6 a 8)')
) as v(position, how, pros, cons)
where o.position = v.position
  and o.question_id = (select q.id from public.knowledge_questions q
    join public.research_projects p on p.id = q.project_id where p.key = 'CON-1' and q.position = 4);
get diagnostics n = row_count; if n <> 2 then raise exception 'options: % rows', n; end if;

insert into public.knowledge_options (question_id, position, label, how, pros, cons)
select q.id, 3, 'Validación propia antes de enviar',
  'ActionForm y Field pasan a usar Form y Field de Base UI: apagan la burbuja, comprueban required y min al enviar, llevan el foco al primero y muestran un mensaje propio en español junto al campo; los errores del servidor siguen saliendo igual',
  'Avisa sin enviar y sin red, con el estilo y el idioma de la app y todos los errores a la vez (afirmaciones 6 y 11). Es el primitivo de Base UI que pide CLAUDE.md para lo que el HTML no da',
  'Cambia la base de ActionForm y Field, que usan todas las pantallas, y hay que escribir un mensaje por tipo de fallo. Lo que solo sabe el servidor (un duplicado) sigue necesitando enviar'
from public.knowledge_questions q
where q.position = 4 and q.project_id = (select id from public.research_projects where key = 'CON-1');
get diagnostics n = row_count; if n <> 1 then raise exception 'option 3: % rows', n; end if;

update public.knowledge_questions q
set context = 'Un obligatorio vacío muestra la burbuja del navegador, en su idioma y efímera, mientras lo demás sale junto al campo con el estilo de la app; cinco campos con min="0" dejan pasar un 0 que rechaza el servidor (UX-018). DESIGN.md no dice nada. Lo que faltaba investigar (por qué GOV.UK apaga la validación del navegador, qué dicen WCAG y otras guías de la nativa, qué hay en el código y qué da Base UI) está en las afirmaciones 4 a 12.',
    recommendation = 'Validación propia antes de enviar, con Form y Field de Base UI (opción 3): tiene lo bueno de GOV.UK (un estilo, un idioma, el error junto al campo y todos a la vez: afirmaciones 4, 6 y 9) sin perder el aviso sin red de la nativa (afirmación 12), y es el primitivo que ya usa la app. Valida al enviar, no al salir del campo (afirmaciones 4 y 9), y los mensajes dicen qué hacer, no solo «Obligatorio» (afirmación 5).',
    recommended_option_id = (select o.id from public.knowledge_options o where o.question_id = q.id and o.position = 3)
where q.position = 4 and q.project_id = (select id from public.research_projects where key = 'CON-1')
  and q.decision is null;
get diagnostics n = row_count; if n <> 1 then raise exception 'question: % rows', n; end if;

if (select statements from public.v_knowledge_questions
    where position = 4 and project_id = (select id from public.research_projects where key = 'CON-1')) <> 12 then
  raise exception 'question 4 should have 12 statements';
end if;
