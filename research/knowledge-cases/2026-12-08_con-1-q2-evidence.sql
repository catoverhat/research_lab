-- CON-1, question 2 («Sin conexión, ¿qué pasa con lo que se está enviando?»): the research that was pending, done
-- on 2026-12-08. What Next's retry covers and how (its guide and config reference), the risk of saving twice, how
-- the app fails today, React's rule for errors in useActionState, and what WCAG (SC 3.3.7), NN/g and web.dev ask.
-- The context, both options and the recommendation updated to match. Run after 2026-12-07_con-1-ux.sql.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.knowledge_statements (question_id, position, statement, basis, source_title, source_url, source_date, evidence, noted_on)
select q.id, v.position, v.statement, v.basis, v.source_title, v.source_url, v.source_date, v.evidence, '2026-12-08'
from (values
  (5, 'El reintento de experimental.useOffline solo cubre las peticiones del framework (navegaciones, prefetch y Server Actions): un fetch() hecho directamente desde un componente de cliente, como una subida con supabase-js, sigue su propia política. Recargar la página sin red sigue fallando; para eso haría falta un service worker.',
   'read', 'Next.js 16.5: Offline support', null, 'Next.js 16.5.0',
   'node_modules/next/dist/docs/app/guides/offline-support.md, introducción y nota de «Enable offline detection and see the default behavior»'),
  (6, 'Con la opción activada, una Server Action cuyo fetch() falla por la red espera a que vuelva la conexión y entonces se envía una vez; el sondeo no se rinde nunca. La documentación no dice qué pasa si el servidor ya la había ejecutado.',
   'read', 'Next.js 16.5: useOffline (configuración)', null, 'Next.js 16.5.0',
   'node_modules/next/dist/docs/app/api-reference/config/next-config-js/useOffline.md, «How retry works»'),
  (7, 'Si la red se corta después de que el servidor guardó y antes de que llegue la respuesta, reintentar, solo o a mano, guarda otra vez: por ejemplo, un precio duplicado, que hoy no se corrige ni se borra desde la app (pregunta 3). La captura lo evita en parte: si ya se creó, reintentar sube las fotos a la misma.',
   'inferred', null, null, null,
   'src/core/products/capture-form.tsx:64-72,149-153'),
  (8, 'En Research Lab, desde f905bce un envío sin red ya no muestra la página de Next en inglés, sino la de error de la app; pero el formulario se desmonta con ella y se pierden igual lo escrito y las fotos, porque ActionForm no atrapa el rechazo, ni la captura el de startCapture y finishCapture. No se volvió a probar en la app.',
   'inferred', null, null, null,
   'src/shared/ui/form.tsx:67-77; src/core/products/capture-form.tsx:150,171; src/app/(app)/error.tsx'),
  (9, 'Si la acción de useActionState lanza un error, React cancela las acciones en cola y muestra el Error Boundary más cercano. Para los errores conocidos, la documentación pide atraparlos dentro de la acción y devolverlos como estado.',
   'read', 'React: useActionState', 'https://react.dev/reference/react/useActionState', 'Sin fecha (ejemplos con React 19.0.0)',
   '«Caveats», «Handling errors» y «Troubleshooting: My actions are being skipped»'),
  (10, 'Lo que la persona ya escribió en el mismo proceso no se le vuelve a pedir: se rellena solo o se puede elegir (SC 3.3.7 Redundant Entry, nivel A). Su ejemplo: un pago rechazado por un error no borra lo enviado. No obliga a guardarlo entre sesiones.',
   'read', 'W3C: Understanding SC 3.3.7 Redundant Entry', 'https://www.w3.org/WAI/WCAG22/Understanding/redundant-entry.html', 'Actualizado el 17/09/2025',
   'Success Criterion, Intent y Examples'),
  (11, 'Hay que conservar lo que la persona escribió, para que corrija en vez de empezar de nuevo; decir con precisión qué pasó, ofrecer cómo resolverlo y mostrarlo junto a donde ocurrió.',
   'read', 'NN/g: Error-Message Guidelines', 'https://www.nngroup.com/articles/error-message-guidelines/', '14/05/2023',
   '«Preserve the user''s input», «Concisely and precisely describe the issue», «Offer constructive advice» y «Display the error message close to the error''s source»'),
  (12, 'Ante un fallo de red, hay que decir el estado de la app y lo que aún se puede hacer («Messages will be sent when the network is restored»), dejar seguir usándola y poner en cola las tareas para enviarlas cuando mejore la conexión.',
   'read', 'web.dev: Offline UX design guidelines', 'https://web.dev/articles/offline-ux-design-guidelines', '10/11/2016',
   '«Inform users of state» y «Don''t block content»')
) as v(position, statement, basis, source_title, source_url, source_date, evidence)
join public.knowledge_questions q on q.position = 2
  and q.project_id = (select id from public.research_projects where key = 'CON-1');
get diagnostics n = row_count; if n <> 8 then raise exception 'statements: % rows', n; end if;

update public.knowledge_questions
set context = 'Con la red cortada, guardar una captura o un precio tumbaba la página y se perdían las fotos y lo escrito (UX-013, gravedad 4). Desde f905bce sale la página de error de la app, en español, pero se pierde lo mismo (afirmación 8). La captura se hace en la tienda, donde puede no haber cobertura. Lo que faltaba investigar (qué cubre el reintento de Next, el riesgo de guardar dos veces y qué piden los estándares) está en las afirmaciones 5 a 12.',
    recommendation = 'Atrapar el error en el formulario compartido, con la API estable: decir junto al botón que no hubo conexión y que lo escrito sigue ahí, y conservar lo escrito y las fotos para reintentar (afirmaciones 9 a 11). Esperar y reintentar solo cuando useOffline deje de ser experimental, y con una forma de no guardar dos veces (afirmación 7).'
where position = 2 and project_id = (select id from public.research_projects where key = 'CON-1');
get diagnostics n = row_count; if n <> 1 then raise exception 'question: % rows', n; end if;

update public.knowledge_options o
set pros = v.pros, cons = v.cons
from (values
  (1, 'API estable y un solo sitio: el formulario compartido. Nada se pierde y la persona decide cuándo reintentar, como piden el SC 3.3.7 y NN/g',
      'Hay que reintentar a mano. Si la respuesta se perdió después de guardar, reintentar guarda dos veces (afirmación 7)'),
  (2, 'No hay que reintentar a mano, y web.dev recomienda poner en cola lo que no se pudo enviar',
      'Es experimental en Next 16.5 y puede cambiar. No cubre las subidas con fetch directo (las fotos de la captura) ni recargar sin red, y reintenta solo también si el servidor ya había guardado (afirmaciones 5 a 7)')
) as v(position, pros, cons)
where o.position = v.position
  and o.question_id = (select q.id from public.knowledge_questions q
    join public.research_projects p on p.id = q.project_id where p.key = 'CON-1' and q.position = 2);
get diagnostics n = row_count; if n <> 2 then raise exception 'options: % rows', n; end if;

if (select statements from public.v_knowledge_questions
    where position = 2 and project_id = (select id from public.research_projects where key = 'CON-1')) <> 12 then
  raise exception 'question 2 should have 12 statements';
end if;
