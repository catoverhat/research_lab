-- First knowledge project (2026-12-07): CON-1 «UX de Research Lab», with its first questions. Ten are the
-- UX decisions left open by the audit (docs/design/ux-audit.md, «Para decidir»); two are already decided and
-- applied: the camera or gallery question (research/knowledge/2026-12-06_camara-o-galeria-en-el-movil.md) and
-- the UX standards and reviewers (research/knowledge/2026-12-07_estandares-de-ux.md). Every statement comes from
-- those write-ups, the audits in docs/design/audits/ or the files it cites; nothing new is claimed here.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.research_projects (title, objective, scope, status, module) values (
  'UX de Research Lab',
  'Decidir cómo debe comportarse la interfaz de Research Lab a partir de estándares de usabilidad, sus fuentes y la experiencia de uso, y comprobar si cada decisión funcionó al aplicarla.',
  'Las decisiones de UX de la app: estados, formularios, errores, borrados, catas y revisores. No incluye el aspecto visual, que fija docs/design/DESIGN.md.',
  'active', 'knowledge'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'project: % rows', n; end if;

-- Questions: position, question, context, review date.
insert into public.knowledge_questions (project_id, position, question, context, review_on)
select (select id from public.research_projects where module = 'knowledge' and title = 'UX de Research Lab'),
       v.position, v.question, v.context, v.review_on::date
from (values
  (1, '¿Cómo se confirma un éxito: un aviso emergente (toast), un aviso en la página o los dos?',
   'Hoy guardar sin cambiar de página deja «Guardado.» al final del formulario, igual para todo y sin irse; crear y borrar redirigen sin decir nada (UX-004, UX-006). Casi todos los éxitos redirigen; los que no (precio, notas, evaluación) necesitan algo junto a su botón. Falta investigar si un aviso que se cierra solo cumple los SC 2.2.1 y 4.1.3.', null),
  (2, 'Sin conexión, ¿qué pasa con lo que se está enviando?',
   'Con la red cortada, guardar una captura o un precio tumba la página y se pierden las fotos y lo escrito (UX-013, gravedad 4). La captura se hace en la tienda, donde puede no haber cobertura.', null),
  (3, '¿Cómo se corrige un precio mal tecleado?',
   'Un precio no se edita ni se borra desde la app, entra en los costes de recetas y experimentos, y nada avisa antes de guardarlo (UX-014). La regla «los precios solo se añaden» vive en la app, no en la base.', null),
  (4, '¿Se valida con el navegador o con mensajes propios?',
   'Un obligatorio vacío muestra la burbuja del navegador, en su idioma y efímera, mientras lo demás sale junto al campo con el estilo de la app; min="0" deja pasar un 0 que rechaza el servidor (UX-018). DESIGN.md no dice nada.', null),
  (5, '¿Se pueden borrar proyectos y corregir proveedores?',
   'Un proyecto no se puede borrar: uno creado por error queda para siempre y gasta su clave. Un proveedor mal escrito queda como sugerencia en todos los formularios, y no hay pantalla de proveedores (UX-021). En la auditoría hubo que borrarlos por SQL.', null),
  (6, '¿Las hipótesis se crean desde la app?',
   'El alta de experimento pide «Hipótesis que pone a prueba», pero la app no deja crear hipótesis ni dice cómo se añaden (UX-023).', null),
  (7, 'En una evaluación de herramienta, ¿la decisión va antes o después de las comprobaciones, y se guarda un motivo?',
   '«Decisión» sale tres veces seguidas y el formulario va antes de las comprobaciones en las que se basa (UX-026). En HER-1 la tabla de evaluaciones empieza muy abajo y no hay filtro «Sin decidir» (UX-022). Cuando la decisión no coincide con la recomendación, no hay dónde escribir por qué.', null),
  (8, '¿Cómo se evita que quien prueba vea las notas de los demás en una cata?',
   'El formulario de evaluación sensorial va después de la tabla «Notas por evaluador», con las notas y comentarios de los demás. Si el móvil pasa de mano en mano, quien prueba después ve lo que puntuaron los anteriores.', null),
  (9, '¿La escala de agrado se muestra de 9 a 1 o de 1 a 9?',
   'Hoy va de 9 a 1, lo mejor primero, así que con las flechas del teclado «abajo» es «peor». Es coherente, pero no se ha confirmado que sea lo que se espera.', null),
  (10, '¿Qué escala de gravedad usan los revisores de UX?',
   'ux-auditor usa la de NN/g (0 a 4 por problema) y ui-ux-reviewer la suya (bloquea, confunde, pulido). Se dejó así «por ahora» el 07/12/2026, a falta de la decisión del usuario.', null),
  (11, '¿Cómo deja una web elegir entre la cámara y la galería al subir una foto en el móvil?',
   'La página «Capturar producto» tenía un solo <input type="file" accept="image/*"> por hueco, sin capture. En el Android del usuario, con Chrome, abría directamente la galería y no ofrecía la cámara.', '2027-12-06'),
  (12, '¿Contra qué estándares se revisa la UX de la app, y con qué agentes?',
   'La app no mostraba nada mientras cargaba y no confirmaba lo que hacía, y ningún revisor lo señaló: comprobaban reglas sobre lo que existía, en el diff, y no buscaban lo que faltaba.', '2027-12-07')
) as v(position, question, context, review_on);
get diagnostics n = row_count; if n <> 12 then raise exception 'questions: % rows', n; end if;

-- Options: question position, option position, label, how, pros, cons.
insert into public.knowledge_options (question_id, position, label, how, pros, cons)
select q.id, v.position, v.label, v.how, v.pros, v.cons
from (values
  (1, 1, 'Aviso emergente (toast)', 'El Toast de Base UI, con role="status", para todo éxito', 'No ocupa sitio. Es lo habitual en apps y shadcn ya lo hace con Base UI', 'Desaparece: lo que no se lee a tiempo se pierde. Falta comprobar cómo cumple los SC 2.2.1 y 4.1.3'),
  (1, 2, 'Aviso en la página', 'Tras redirigir, un aviso arriba de la página de destino, como el de GOV.UK, que desaparece al pasar a otra página; sin redirigir, un mensaje de estado junto al botón', 'Patrón probado con personas. Se queda hasta cambiar de página. No necesita JavaScript', 'Ocupa sitio. Si aparece sin cambiar de página, empuja el contenido (CLS)'),
  (1, 3, 'Los dos', 'Aviso en la página tras redirigir y toast al guardar sin cambiar de página', 'Cada uno donde mejor funciona', 'Dos patrones que mantener'),
  (2, 1, 'Atrapar el error', 'El formulario captura el fallo de red, dice qué pasó junto a él y conserva lo escrito y las fotos para reintentar', 'API estable. Nada se pierde y la persona decide cuándo reintentar', 'Hay que reintentar a mano'),
  (2, 2, 'Esperar y reintentar', 'Activar experimental.useOffline: la acción queda pendiente y se repite sola al volver la red, con un aviso de «Esperando conexión»', 'No hay que reintentar a mano', 'Es experimental en Next 16.5 y puede cambiar'),
  (3, 1, 'Anular con motivo', 'Una fila nueva anula el precio equivocado y dice por qué; el historial queda entero', 'Mantiene «los precios solo se añaden» y deja rastro', 'Una tabla o columna nueva en la base'),
  (3, 2, 'Borrar', 'Permitir borrar un precio, con confirmación', 'Simple', 'Rompe «los precios solo se añaden» y borra historia'),
  (3, 3, 'Solo avisar antes', 'Si el precio se aleja mucho del último, preguntar antes de guardarlo', 'Evita el error en origen (SC 3.3.4)', 'No arregla el que ya se guardó'),
  (4, 1, 'Validación propia', 'novalidate en los formularios: valida el servidor y los errores salen junto a cada campo, con un resumen arriba en los largos, como GOV.UK', 'Un solo estilo y un solo idioma; mensajes que dicen qué hacer', 'Hace falta enviar para ver el error'),
  (4, 2, 'Validación nativa alineada', 'Se queda la del navegador, alineando required y min con el esquema', 'Avisa sin enviar', 'Burbuja efímera, en el idioma del navegador y con otro estilo'),
  (5, 1, 'Archivar y pantalla de proveedores', 'Los proyectos se archivan, no se borran; una pantalla de proveedores permite renombrarlos o unirlos', 'Respeta «lo normal es archivarlo» y la clave nunca cambia', 'Un proyecto creado por error sigue ocupando su clave'),
  (5, 2, 'Borrar proyectos vacíos', 'Se puede borrar un proyecto sin datos (sin recetas, experimentos, evaluaciones ni preguntas), y además la pantalla de proveedores', 'Deshace un error al crear', 'La clave borrada vuelve a quedar libre y podría reutilizarse'),
  (6, 1, 'Crearlas desde la app', 'Un formulario de hipótesis en la sección de evidencia del proyecto', 'El alta de experimento deja de pedir algo imposible', 'Adelanta trabajo que el plan dejó para scripts'),
  (6, 2, 'Explicarlo en el vacío', 'El vacío dice que las hipótesis se cargan por script, y el alta de experimento no las pide si no hay', 'Mínimo y honesto con el plan actual', 'Sigue sin poder crearse desde el móvil'),
  (7, 1, 'Comprobaciones primero', 'Primero las comprobaciones, después la decisión con un motivo opcional; «Decisión» una sola vez; filtro «Sin decidir» en HER-1', 'Se decide después de leer lo que lo sostiene, y queda por qué', 'Cambia el orden de una pantalla conocida'),
  (7, 2, 'Como hoy', 'Mantener el orden actual', 'Nada que cambiar', 'Se decide antes de leer las comprobaciones'),
  (8, 1, 'Formulario primero', 'El formulario de evaluación va antes de la tabla de notas, y la tabla queda plegada', 'Cambio pequeño', 'Quien abre la tabla sigue viendo las notas'),
  (8, 2, 'Modo cata', 'Al evaluar, las notas de los demás se ocultan hasta terminar', 'Evita el sesgo de verdad', 'Más trabajo y un estado nuevo en la pantalla'),
  (9, 1, 'De 9 a 1', 'Como hoy: lo mejor primero', 'Nada que cambiar', 'Con las flechas, «abajo» es «peor»'),
  (9, 2, 'De 1 a 9', 'Lo peor primero', 'Con las flechas, «abajo» es «mejor»', 'Cambia la escala que ya se conoce'),
  (10, 1, 'NN/g en los dos', 'Los dos revisores usan la gravedad de 0 a 4 de NN/g', 'Una sola escala, la estándar', 'Cambia la de ui-ux-reviewer'),
  (10, 2, 'Cada uno la suya', 'ux-auditor con NN/g; ui-ux-reviewer con bloquea, confunde y pulido', 'Nada que cambiar', 'Dos escalas para lo mismo'),
  (11, 1, 'Dos botones', 'Uno con capture="environment" («Cámara») y otro sin él («Galería»)', 'Solo comportamiento estándar: nada queda a la suerte del navegador. Un toque. Lo recomienda AddPipe', 'Ocupa más sitio'),
  (11, 2, 'Menú propio', 'Un menú «¿Cámara o galería?» que dispara uno de esos dos inputs', 'El mismo mecanismo, igual de fiable', 'Un toque más; en iPhone, «Galería» muestra además el menú de iOS'),
  (11, 3, 'Trucos en accept', 'android/allowCamera, text/plain o .pdf en accept', 'Un solo botón', 'No estándar, admiten otros archivos, frágiles'),
  (11, 4, 'Cámara en la página', 'getUserMedia', 'Control total', 'Mucho más código y permisos; peor foto para leer etiquetas'),
  (12, 1, 'Ampliar ui-ux-reviewer y crear ux-auditor', 'ui-ux-reviewer revisa los estados y lo que falta en cada entrega; ux-auditor audita la app contra una rúbrica adaptada de Impeccable (Nielsen, WCAG 2.2 AA y estados)', 'Cierra el hueco en cada entrega y añade una auditoría con estándares', 'Una evaluación heurística no sustituye a observar a la persona'),
  (12, 2, 'Impeccable completo', 'Instalar la skill de Impeccable con sus comandos', 'Lo más completo encontrado', 'Su propia dirección de diseño choca con DESIGN.md; 45 archivos en inglés'),
  (12, 3, 'Skills de la comunidad', 'Una skill de Nielsen de la comunidad', 'Ya escrita', 'Ninguna mejoró la rúbrica de Impeccable (evaluadas en HER-1)')
) as v(question, position, label, how, pros, cons)
join public.knowledge_questions q on q.position = v.question
  and q.project_id = (select id from public.research_projects where module = 'knowledge' and title = 'UX de Research Lab');
get diagnostics n = row_count; if n <> 29 then raise exception 'options: % rows', n; end if;

-- Statements: question position, position, statement, basis, source title, URL, date as the source gives it, where to see it, read on.
insert into public.knowledge_statements (question_id, position, statement, basis, source_title, source_url, source_date, evidence, noted_on)
select q.id, v.position, v.statement, v.basis, v.source_title, v.source_url, v.source_date, v.evidence, v.noted_on::date
from (values
  -- 1. Success
  (1, 1, 'El aviso verde de GOV.UK confirma que pasó algo que la persona esperaba, sirve para el resultado de lo que acaba de hacer cuando aún no termina su recorrido, lleva role="alert" para que el foco vaya a él al cargar la página, desaparece al pasar a otra página y no se usa para errores de validación.', 'read', 'GOV.UK Design System: Notification banner', 'https://design-system.service.gov.uk/components/notification-banner/', 'Último cambio en agosto de 2022', null, '2026-12-07'),
  (1, 2, 'La página de confirmación de GOV.UK va al final de una transacción, no a mitad de un recorrido.', 'read', 'GOV.UK Design System: Confirmation pages', 'https://design-system.service.gov.uk/patterns/confirmation-pages/', 'Sin fecha', null, '2026-12-07'),
  (1, 3, 'En las páginas de GOV.UK leídas no aparece ningún aviso emergente (toast); no se revisó su lista completa de componentes.', 'inferred', 'GOV.UK Design System', 'https://design-system.service.gov.uk/', null, null, '2026-12-07'),
  (1, 4, 'shadcn/ui usa Base UI por defecto desde julio de 2026, y su Toast nuevo está hecho con los primitivos de Base UI.', 'read', 'shadcn/ui: July 2026 – Toast', 'https://ui.shadcn.com/docs/changelog/2026-07-toast', 'Julio de 2026', null, '2026-12-07'),
  (1, 5, 'Base UI 1.9.0, ya instalado, trae Toast con gestor global, apilado, promesas y deshacer.', 'read', 'Base UI 1.9.0: Toast', null, 'Versión 1.9.0', 'node_modules/@base-ui/react/docs/react/components/toast.md', '2026-12-07'),
  (1, 6, 'Crear producto, proyecto, receta y experimento, y borrar experimento, receta y producto, terminan sin ningún aviso y con el foco en <body>.', 'observed', 'Auditoría de UX con ux-auditor', null, '07/12/2026', 'docs/design/audits/2026-12-07_ux-auditor.md, seguimiento de U4', '2026-12-07'),
  -- 2. Offline
  (2, 1, 'Sin conexión, «Guardar captura» o «Añadir precio» tumban la página: sale la de Next, en inglés, y se pierden las fotos, el nombre, la nota y el precio escrito.', 'observed', 'Auditoría de UX con ux-auditor', null, '07/12/2026', 'docs/design/audits/2026-12-07_ux-auditor.md, A1', '2026-12-07'),
  (2, 2, 'Sin la opción experimental, una Server Action llamada sin red lanza un error de red y la promesa se rechaza: el formulario tiene que atraparlo y decidir qué hacer.', 'read', 'Next.js 16.5: Offline support', null, 'Next.js 16.5.0', 'node_modules/next/dist/docs/app/guides/offline-support.md, «Retry Server Actions after the network returns»', '2026-12-07'),
  (2, 3, 'Con experimental.useOffline, la llamada queda pendiente hasta que vuelve la red, se repite y la promesa se resuelve con la respuesta del servidor.', 'read', 'Next.js 16.5: Offline support', null, 'Next.js 16.5.0', 'node_modules/next/dist/docs/app/guides/offline-support.md, «Retry Server Actions after the network returns»', '2026-12-07'),
  (2, 4, 'El hook useOffline es experimental y, sin activar la opción, siempre devuelve false.', 'read', 'Next.js 16.5: useOffline', null, 'Next.js 16.5.0', 'node_modules/next/dist/docs/app/api-reference/functions/use-offline.md', '2026-12-07'),
  -- 3. Prices
  (3, 1, 'Un precio mal tecleado no se puede editar ni borrar desde la app y entra en el coste de recetas y experimentos; no hay aviso antes de guardarlo.', 'observed', 'Auditoría de UX con ux-auditor', null, '07/12/2026', 'docs/design/audits/2026-12-07_ux-auditor.md, A2', '2026-12-07'),
  (3, 2, 'La base concede delete sobre product_prices y ningún trigger lo impide: la regla «los precios solo se añaden» la cumple solo la app.', 'read', 'Migración research_core', null, '27/11/2026', 'supabase/migrations/20261127015450_research_core.sql:253', '2026-12-07'),
  (3, 3, 'CLAUDE.md: «Una regla vive en un solo sitio. Si protege los datos, ese sitio es la base», y «Los precios solo se añaden».', 'read', 'CLAUDE.md del proyecto', null, null, 'CLAUDE.md, «Forma de trabajar» y «Reglas de datos»', '2026-12-07'),
  (3, 4, 'WCAG 2.2, SC 3.3.4 Error Prevention (Legal, Financial, Data), nivel AA: lo que causa compromisos financieros o cambia datos se puede revertir, se comprueba o se confirma. El nivel sale de un resumen: la página del W3C llegó cortada.', 'read', 'W3C: WCAG 2.2', 'https://www.w3.org/TR/WCAG22/', '12/12/2024', 'research/knowledge/2026-12-07_estandares-de-ux.md, hallazgo 9', '2026-12-07'),
  -- 4. Validation
  (4, 1, 'Un obligatorio vacío muestra la burbuja del navegador, en su idioma, de una en una y efímera; lo demás sale junto al campo con el estilo de la app; min="0" deja pasar un 0 que luego rechaza el servidor.', 'observed', 'Auditoría de UX con ux-auditor', null, '07/12/2026', 'docs/design/audits/2026-12-07_ux-auditor.md, A6', '2026-12-07'),
  (4, 2, 'GOV.UK muestra siempre un resumen de errores si hay un error de validación, aunque sea uno, arriba del main, y lleva el foco a él; cada campo con error lleva además su mensaje.', 'read', 'GOV.UK Design System: Error summary', 'https://design-system.service.gov.uk/components/error-summary/', 'Último cambio en febrero de 2025', null, '2026-12-07'),
  (4, 3, 'La validación del servidor ya sale junto al campo, lleva el foco al primero y conserva lo escrito.', 'observed', 'Auditoría de UX con ux-auditor', null, '07/12/2026', 'docs/design/audits/2026-12-07_ux-auditor.md, «Lo que funciona»', '2026-12-07'),
  -- 5. Projects and suppliers
  (5, 1, 'Un proyecto no se puede borrar: uno con el tipo equivocado queda para siempre y gasta su clave. Un proveedor mal escrito queda como sugerencia en todos los formularios.', 'observed', 'Auditoría de UX con ux-auditor', null, '07/12/2026', 'docs/design/audits/2026-12-07_ux-auditor.md, A9', '2026-12-07'),
  (5, 2, 'En el glosario, de un proyecto «lo normal es archivarlo, no borrarlo», y su tipo y su clave no cambian.', 'read', 'Glosario del proyecto', null, null, 'docs/glossary.md, fila «Proyecto»', '2026-12-07'),
  (5, 3, 'La clave de un proyecto se calcula como la mayor del dueño en ese tipo más uno: al borrar el último, su clave vuelve a quedar libre.', 'observed', 'Limpieza tras la auditoría', null, '07/12/2026', 'supabase/migrations/20261203220614_project_organization.sql:94; ALI-2 borrado por SQL el 07/12/2026', '2026-12-07'),
  -- 6. Hypotheses
  (6, 1, 'El alta de experimento pide «Hipótesis que pone a prueba», pero desde la app no se puede crear ninguna, y el vacío no dice cómo se añaden.', 'observed', 'Auditoría de UX con ux-auditor', null, '07/12/2026', 'docs/design/audits/2026-12-07_ux-auditor.md, A11', '2026-12-07'),
  (6, 2, 'El plan de implementación dejó fuera de la fase 3 las hipótesis y los hallazgos en la UI: siguen cargándose por scripts.', 'read', 'Plan de implementación', null, null, 'docs/implementation-plan.md:39', '2026-12-07'),
  -- 7. Tool evaluation
  (7, 1, '«Decisión» sale tres veces seguidas (cifra, título y etiqueta), y el formulario va antes de las comprobaciones en las que se basa.', 'observed', 'Auditoría de UX con ux-auditor', null, '07/12/2026', 'docs/design/audits/2026-12-07_ux-auditor.md, A14', '2026-12-07'),
  (7, 2, 'La tabla de evaluaciones de HER-1 empieza a 1865 px, bajo cinco conclusiones largas, sin buscador ni filtro «Sin decidir».', 'observed', 'Auditoría de UX con ux-auditor', null, '07/12/2026', 'docs/design/audits/2026-12-07_ux-auditor.md, A10', '2026-12-07'),
  (7, 3, 'La recomendación es del agente y la decisión del usuario, y pueden no coincidir.', 'read', 'Diseño de la base, decisión 22', null, null, 'docs/database-design.md, decisión 22', '2026-12-07'),
  -- 8. Blind tasting
  (8, 1, 'El formulario de evaluación sensorial va después de la tabla «Notas por evaluador», con las notas y comentarios de los demás.', 'observed', 'Auditoría de UX con ux-auditor', null, '07/12/2026', 'docs/design/audits/2026-12-07_ux-auditor.md, «Para decidir», punto 8', '2026-12-07'),
  (8, 2, 'Quienes prueban (familia y amigos) aparecen como evaluadores, con su nombre o con un código si la cata es anónima, y no tienen cuenta.', 'read', 'Visión del proyecto', null, null, 'docs/vision.md:23', '2026-12-07'),
  (8, 3, 'Ver las notas de quien probó antes puede influir en la nota propia. No se buscó una fuente para esto.', 'inferred', null, null, null, null, '2026-12-07'),
  -- 9. Liking scale
  (9, 1, 'La escala de agrado va de 9 a 1, lo mejor primero, así que con las flechas «abajo» es «peor».', 'observed', 'Auditoría de UX con ux-auditor', null, '07/12/2026', 'docs/design/audits/2026-12-07_ux-auditor.md, «Para decidir», punto 9', '2026-12-07'),
  (9, 2, 'Las recetas se puntúan con la escala hedónica de 9 puntos, decidida el 02/12/2026.', 'read', 'Escalas del proyecto', null, '02/12/2026', 'docs/scales.md', '2026-12-07'),
  -- 10. Severity scale
  (10, 1, 'NN/g puntúa cada problema de 0 a 4: no es un problema, cosmético, menor, mayor y catástrofe.', 'read', 'NN/g: Severity Ratings for Usability Problems', 'https://www.nngroup.com/articles/how-to-rate-the-severity-of-usability-problems/', '01/11/1994', null, '2026-12-07'),
  (10, 2, 'ui-ux-reviewer clasifica sus hallazgos en bloquea, confunde y pulido.', 'read', 'Agente ui-ux-reviewer', null, null, '.claude/agents/ui-ux-reviewer.md, «Respuesta»', '2026-12-07'),
  -- 11. Camera or gallery (research/knowledge/2026-12-06_camara-o-galeria-en-el-movil.md)
  (11, 1, 'En el Android del usuario, con Chrome, accept="image/*" sin capture abre la galería y no ofrece la cámara.', 'observed', 'Prueba del usuario', null, '06/12/2026', 'El móvil del usuario, 06/12/2026', '2026-12-06'),
  (11, 2, 'Desde Android 14, Chrome y Edge abren el selector de fotos de Android, que no tiene cámara, si el input solo acepta imágenes o vídeos; Android 13 o anterior, y Firefox, siguen ofreciendo cámara o archivos.', 'claimed', 'AddPipe: la cámara desaparece del input en Android 14/15', 'https://blog.addpipe.com/html-file-input-accept-video-camera-option-is-missing-android-14-15/', '15/07/2025', null, '2026-12-06'),
  (11, 3, 'capture="environment" abre directamente la cámara trasera, sin dar a elegir la galería.', 'read', 'MDN: el atributo capture', 'https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes/capture', null, null, '2026-12-06'),
  (11, 4, 'Hay trucos en accept que devuelven la cámara (android/allowCamera, text/plain, .pdf, image/*;capture=camera), pero no son estándar, dejan elegir archivos que no son fotos y pueden dejar de funcionar.', 'claimed', 'Gist de danawoodman y sus comentarios', 'https://gist.github.com/danawoodman/4788404bc620d5392d111dba98c73873', 'Agosto de 2025 y agosto de 2026', null, '2026-12-06'),
  (11, 5, 'En iPhone, Safari con accept="image/*" muestra su propio menú: hacer foto, fototeca o archivo.', 'claimed', 'web.dev: capturar imágenes', 'https://web.dev/articles/media-capturing-images.md.txt', 'Anterior al cambio de Android 14', null, '2026-12-06'),
  (11, 6, 'Un hilo dice que capture tampoco abre la cámara en Android 14 o posterior, pero habla de la WebView de Obsidian, no de Chrome.', 'claimed', 'Obsidian: capture en Android 14+', 'https://forum.obsidian.md/t/cant-access-camera-using-input-with-capture-attribute-on-android-14/112657', '25/03/2026', null, '2026-12-06'),
  -- 12. UX standards and reviewers (research/knowledge/2026-12-07_estandares-de-ux.md)
  (12, 1, 'Las 10 heurísticas de Nielsen, en orden: Visibility of System Status, Match Between the System and the Real World, User Control and Freedom, Consistency and Standards, Error Prevention, Recognition Rather than Recall, Flexibility and Efficiency of Use, Aesthetic and Minimalist Design, Help Users Recognize, Diagnose, and Recover from Errors, y Help and Documentation. Se pueden usar citando a Jakob Nielsen.', 'read', 'NN/g: 10 Usability Heuristics for User Interface Design', 'https://www.nngroup.com/articles/ten-usability-heuristics/', '24/04/1994; revisado el 30/01/2024', null, '2026-12-07'),
  (12, 2, 'Los límites de respuesta: 0,1 s para que parezca instantáneo, 1 s para no cortar el hilo del pensamiento y 10 s para no perder la atención.', 'read', 'NN/g: Response Times, The 3 Important Limits', 'https://www.nngroup.com/articles/response-times-3-important-limits/', '01/01/1993; nota de 2014', null, '2026-12-07'),
  (12, 3, 'Core Web Vitals buenos: LCP ≤ 2,5 s, INP ≤ 200 ms y CLS ≤ 0,1, en el percentil 75 de las cargas.', 'read', 'web.dev: Web Vitals', 'https://web.dev/articles/vitals', '04/05/2020; actualizado el 31/10/2024', null, '2026-12-07'),
  (12, 4, 'WCAG 2.2 es Recomendación del W3C desde el 12/12/2024.', 'read', 'W3C: WCAG 2.2', 'https://www.w3.org/TR/WCAG22/', '12/12/2024', null, '2026-12-07'),
  (12, 5, 'El diálogo de alerta de la APG es un diálogo modal; en un paso final y difícil de deshacer, el foco inicial va a la acción menos destructiva.', 'read', 'W3C APG: Alert Dialog y Dialog (Modal)', 'https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/', '© 2026', null, '2026-12-07'),
  (12, 6, 'La rúbrica de critique y harden de Impeccable (d94baf8) da, por heurística, qué mirar y cómo puntuarla, y lista los estados; su licencia Apache-2.0 permite copiarla adaptada con atribución.', 'read', 'pbakaus/impeccable en d94baf8', 'https://github.com/pbakaus/impeccable/tree/d94baf8aebc4a470f0e81cddcb0795d7bf4b76a8/skill/reference', '07/12/2026', 'skill/reference/critique-rubric.md:112-138; skill/reference/harden.md:199-243; HER-1', '2026-12-07'),
  (12, 7, 'Las revisiones de UX existentes miraban una pantalla ya cargada o el diff; ninguna recorría tareas, miraba los estados entre la acción y la respuesta ni buscaba lo que faltaba.', 'observed', 'Auditoría estática de UX', null, '07/12/2026', 'docs/design/audits/2026-12-07_estatica.md; docs/design/ux-audit.md, «Qué revisa hoy cada pieza»', '2026-12-07')
) as v(question, position, statement, basis, source_title, source_url, source_date, evidence, noted_on)
join public.knowledge_questions q on q.position = v.question
  and q.project_id = (select id from public.research_projects where module = 'knowledge' and title = 'UX de Research Lab');
get diagnostics n = row_count; if n <> 45 then raise exception 'statements: % rows', n; end if;

-- Recommendations (the agent's) and, for 11 and 12, the user's decision, its application and result.
update public.knowledge_questions q
set recommendation = v.recommendation,
    recommended_option_id = (select o.id from public.knowledge_options o where o.question_id = q.id and o.position = v.option)
from (values
  (1, 2, 'Aviso en la página tras redirigir y mensaje de estado junto al botón sin redirigir: es el patrón probado de GOV.UK, se queda hasta cambiar de página y no depende de cómo cumpla un toast los SC 2.2.1 y 4.1.3, que falta investigar.'),
  (2, 1, 'Atrapar el error con la API estable y conservar lo escrito y las fotos; esperar y reintentar cuando useOffline deje de ser experimental.'),
  (3, 1, 'Anular con motivo, con la regla en la base, y además avisar antes si el precio se aleja mucho del último.'),
  (4, 1, 'Validación propia, como GOV.UK: un solo estilo e idioma, y mensajes que dicen qué hacer.'),
  (5, 1, 'Archivar y una pantalla de proveedores: respeta que la clave nunca cambie ni se reutilice.'),
  (6, 2, 'Explicarlo en el vacío ahora, como dice el plan; crearlas desde la app cuando el plan lo incluya.'),
  (7, 1, 'Comprobaciones primero y decisión al final, con un motivo opcional para cuando no coincide con la recomendación.'),
  (8, 1, 'Formulario primero y tabla plegada: el cambio más pequeño que evita ver las notas sin querer.'),
  (10, 1, 'La de NN/g en los dos: una sola escala, la estándar.'),
  (11, 1, 'Dos botones: solo comportamiento estándar, nada queda a la suerte del navegador.'),
  (12, 1, 'Ampliar ui-ux-reviewer y crear ux-auditor con la rúbrica de Impeccable adaptada.')
) as v(question, option, recommendation)
where q.position = v.question
  and q.project_id = (select id from public.research_projects where module = 'knowledge' and title = 'UX de Research Lab');
get diagnostics n = row_count; if n <> 11 then raise exception 'recommendations: % rows', n; end if;

update public.knowledge_questions q
set decision = v.decision, decided_on = v.decided_on::date,
    chosen_option_id = (select o.id from public.knowledge_options o where o.question_id = q.id and o.position = v.option),
    applied_in = v.applied_in, applied_on = v.applied_on::date,
    outcome = v.outcome, outcome_notes = v.outcome_notes, checked_on = v.checked_on::date
from (values
  (11, 1, 'Dos botones por hueco vacío, «Cámara» y «Galería».', '2026-12-06',
   'Commit 27140be: src/core/products/capture-form.tsx', '2026-12-06',
   null, null, null),
  (12, 1, 'Ampliar ui-ux-reviewer y crear ux-auditor, con la rúbrica copiada de Impeccable y adaptada (A + B).', '2026-12-07',
   'Commits ae15ea4 y 4801400: docs/design/ux-rubric.md, .claude/agents/ux-auditor.md y .claude/agents/ui-ux-reviewer.md', '2026-12-07',
   'worked', 'La primera auditoría de ux-auditor (07/12/2026) puntuó las 10 heurísticas, encontró 21 problemas nuevos y confirmó los 12 de la auditoría estática; se arreglaron en f905bce. Sin comprobar: un lector de pantalla y un Android reales.', '2026-12-07')
) as v(question, option, decision, decided_on, applied_in, applied_on, outcome, outcome_notes, checked_on)
where q.position = v.question
  and q.project_id = (select id from public.research_projects where module = 'knowledge' and title = 'UX de Research Lab');
get diagnostics n = row_count; if n <> 2 then raise exception 'decisions: % rows', n; end if;

-- Final check
if (select array_agg(status order by position)::text from public.v_knowledge_questions
    where project_id = (select id from public.research_projects where module = 'knowledge' and title = 'UX de Research Lab'))
   is distinct from '{open,open,open,open,open,open,open,open,open,open,applied,checked}' then
  raise exception 'statuses do not match';
end if;
