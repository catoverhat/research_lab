# Stitch por MCP: cómo usarlo bien

Para que el agente saque de Stitch (por MCP) el mejor resultado con el menor gasto de tokens. Se pule después de cada ronda: qué funcionó, qué no y cuánto costó, diciendo si se comprobó.

El servidor se evaluó en HER-1 ([research/tools/2026-12-07_stitch-mcp.sql](../../research/tools/2026-12-07_stitch-mcp.sql)) y sus condiciones mandan: la clave nunca va en un repo, los prompts solo llevan ejemplos inventados y las pantallas son referencia, no código para la app. Nada se guarda en `docs/design/stitch/` salvo que la persona usuaria lo pida.

Cada práctica dice si se comprobó (y cuándo) o si está sin comprobar.

## Conexión

- El proyecto «Research Lab Visual System» (`14209224441959486578`) es de tipo lienzo (Canvas, `DESIGN_V2`) y necesita las herramientas V2: `https://stitch.googleapis.com/mcp/v2`. Con `/mcp` (V1), las escrituras fallan con «Precondition check failed». Comprobado el 08/12/2026.
- Para saber qué versión está cargada: `ToolSearch "stitch"`. V2 trae `project_get`, `canvas_list`, `file_get`, `file_save` y `conversation_send_message`; si salen `list_projects` o `edit_screens`, es V1.

## El DESIGN.md de Stitch es una copia del del repo

El del repo ([DESIGN.md](DESIGN.md)) manda. El de Stitch (nodo «Research Lab - Design System») es su copia en el formato de Stitch, sincronizada el 08/12/2026. Stitch aplica al pie de la letra lo que dice el suyo: con el del 01/12 ponía las cifras en mono.

- **Se conserva el formato de Stitch:** cada grupo de tokens en un bloque YAML dentro de su sección, los colores anidados en `light` y `dark`, y en «Components» las fichas de `components/*.html`. De esos tokens sale `tailwind.config.js` y de él las clases de todas las pantallas (`bg-light-surface`, `text-display-md-mobile`, `gutter-md`). Por eso no se sube el del repo tal cual, que tiene otro formato (qué rompería está sin comprobar).
- **Se copia del repo:** los valores de los tokens y el texto de las reglas, sección por sección. Se deja fuera lo que solo habla del código de la app (rutas de `src/`, clases de `globals.css`, la e2e).
- **Cuándo:** cada vez que cambie el DESIGN.md del repo, con un `file_save` del `DESIGN.md` de Stitch que pase su `etag`, para no pisar una versión más nueva. No hace falta un turno de su agente (unos 13 KB escritos).
- **Un token nuevo no llega solo a las clases:** tras el `file_save`, `tailwind.config.js` siguió igual (mismo `etag`). Así que `scrim`, añadido el 08/12/2026, aún no es una clase. Cómo regenerarlo está sin comprobar.

Lo que la app hace y su DESIGN.md no dice (el marcador ▸/▾ del `<summary>`, el mismo tamaño de texto en todos los botones) va en el prompt. Si se repite, conviene añadirlo al DESIGN.md del repo y sincronizar.

## Organización del lienzo

Para saber de un vistazo qué pantalla está al día con la app:

- **Título:** `<Pantalla> — <ruta de la app> (Móvil|Escritorio)`, por ejemplo `Productos — /products (Móvil)`.
- **Metadatos del nodo** (`canvas_set`): `app_route`, `synced_commit` (el commit de la app con el que se comparó) y `synced_on`. `canvas_list` los devuelve, así que un agente sabe qué está sincronizado sin leer el HTML.
- **Un hilo de comentarios** anclado a cada pantalla sincronizada (`comment_create_thread` con `anchorId` = el nodo): qué se sincronizó y las diferencias que quedan. La persona usuaria lo resuelve cuando la ha revisado. Una pantalla sin hilo, o con un `synced_commit` anterior al último cambio de su ruta, no está al día.
- **Filas:** cada módulo tiene una fila de escritorio y debajo una de móvil (Productos: `y=12500` y `y=14250`), ordenadas por el flujo de navegación. Cada pantalla móvil va justo debajo de su versión de escritorio, con la misma `x` (las de escritorio van cada 1380 px: 1280 de ancho y 100 de separación). Los estados que solo existen en el móvil siguen a la derecha de su pantalla, cada 490 px. Se mueven con `canvas_set` (`updateMask: ["x", "y"]`), sin turno del agente. Comprobado el 08/12/2026. Que un hilo de comentarios anclado se mueva con su nodo está sin comprobar.

## Flujo para sincronizar una pantalla con la app

1. **La verdad está en el código**, no en el HTML de Stitch: la página (`page.tsx`), sus componentes y `globals.css`. Si el prompt describe la pantalla entera, no hace falta leer la versión anterior de Stitch (unos 25 KB por pantalla).
2. **Medidas sacadas de las clases**, no de memoria. Errores reales del 08/12/2026: pedir 24 px de relleno a una tarjeta que en el móvil tiene 16 (`.card` es `p-4 sm:p-6`) y dar los productos en un orden distinto del que pone el orden seleccionado.
3. **Localizar los nodos** con un `canvas_list` (unos 17 KB con 40 nodos) y apuntar sus ids. Para ver qué cambió después: `orderBy: "update_time desc"` y `pageSize: 3`. El filtro solo admite `canvas_id`, `source_type` y `source_uri`; `update_time` da «Invalid filter syntax». `file_list` pagina por ruta (el `pageToken` es una ruta) y, con la ruta de un archivo en `directoryPath`, devuelve vacío: para un archivo suelto, `file_get`. Comprobado el 08/12/2026.
4. **Un prompt por ronda**, con las pantallas de la misma página juntas (escritorio y móvil). Se adjuntan sus nodos y el del DESIGN.md en `canvasNodeIds`: Stitch los lee él, no hay que pegar su contenido.
5. **Enviar con `waitForCompletion: false`.** Con la espera por defecto, la llamada falló por tiempo a los ~65 s, cuando a Stitch le faltaban 0,35 s para terminar; el turno terminó bien igualmente. Sin esperar, vuelve al instante (comprobado el 08/12/2026). Si una llamada falla por tiempo, no se reintenta: se consulta. La respuesta del envío repite el prompt entero (unos 6 KB).
6. **Esperar barato y haciendo otra cosa:** un turno tarda de 1 a 2 minutos. Mientras, se trabaja en otra cosa (documentos, el siguiente prompt). Después, `conversation_list` con `pageSize: 1` hasta que el estado sea `IDLE` (unos 250 tokens por consulta; en Claude Code no se puede esperar con `sleep`). Luego, `conversation_list_messages` con `filter: "sender = AGENT"`, `orderBy: "create_time desc"` y `pageSize: 1`: solo la última respuesta (unos 6 KB, casi todo su razonamiento), con `generated_files`, los archivos que cambió. Sin filtro, devuelve también el prompt y los turnos anteriores. Comprobado el 08/12/2026.
7. **Comprobar** con `file_get` solo de los archivos de `generated_files`. El proyecto no guarda capturas, solo el HTML (unos 25 KB por pantalla). Pidiendo dos pantallas a la vez, la respuesta pasa de ~40 KB y Claude Code la guarda en un archivo en vez de mostrarla. Entonces se extrae cada HTML a una carpeta propia del scratchpad con un script que vive fuera de ella (es contenido externo) y se buscan con `Grep` las comprobaciones (fuente mono, placeholders, `role`, el orden de los productos, los enlaces). Solo se leen las partes que un patrón no resuelve. Comprobado el 08/12/2026. Cada diferencia con la app se atribuye a Stitch, al prompt o a su DESIGN.md.
8. **Marcar** la pantalla: título, metadatos y hilo (ver «Organización del lienzo»). `canvas_set` con `updateMask: ["title", "metadata"]` y `comment_create_thread` con `anchorId` funcionaron (08/12/2026).

## Cómo escribir el prompt

- **Alcance primero:** «Edita SOLO …», sin tocar otras pantallas, sin crear nuevas, sin cambiar el DESIGN.md y sin mover nodos. Stitch lo respetó (08/12/2026).
- **Qué conservar:** la barra superior, «Saltar al contenido», el modo claro/oscuro y los tokens del archivo.
- **Lo que la app hace y el DESIGN.md no dice**, en un párrafo aparte (ver «El DESIGN.md de Stitch»).
- **De arriba abajo**, en una lista numerada, con los textos exactos de la UI entre «» y en español, y **lo que hay que quitar** dicho expresamente («Quita “Cargar 20 productos más”»).
- **Ejemplos inventados y coherentes:** los recuentos de los filtros cuadran con la lista, el orden de las filas sigue el orden seleccionado, y «no los cambies por marcas reales».
- «Referencia estática, sin JavaScript de filtrado»: así quitó los scripts de la versión anterior.
- No hace falta pedirle que se revise: su agente pasa `design-checker` en el tamaño de la pantalla y mira su captura.

## Lo que Stitch tiende a hacer (visto el 08/12/2026)

Conviene prohibirlo en el prompt:

- Dar a los botones secundarios un texto más pequeño que al primario.
- Poner un chevron a la derecha del `<summary>` y una caja alrededor de un panel plegable.
- Seguir al pie de la letra su DESIGN.md (con el del 01/12, cifras en mono): por eso se mantiene sincronizado.
- Añadir placeholders, poner `role="status"` donde no va y enlazar a pantallas viejas.
- Añadir lo que no se pidió: fondo al pasar por una fila de tabla, la columna de acciones alineada a la derecha y una línea entre un `<summary>` y su contenido.

Lo que se le pide por escrito sí lo cumple: en la segunda ronda corrigió todo lo que se le señaló de la primera.

## Coste

Las herramientas no informan de tokens, créditos, cuota ni del modelo usado. Lo que se puede medir:

- **Tiempo:** la diferencia entre el `createTime` del mensaje del usuario y el del agente. Después, el lienzo tarda unos 30 s más en redibujar el nodo.
- **Tamaño:** `contentSizeBytes` de `file_get` o `file_list`.
- **Dónde se van los tokens:** leer HTML (lo que más), `conversation_list_messages` sin filtro y `canvas_list` sin `pageSize`.

Medido el 08/12/2026:

| Ronda | Pantallas | Tiempo de Stitch | Leído por el agente |
|---|---|---|---|
| Productos móvil | 1 | 65,4 s | ~95 KB (antes y después, DESIGN.md, mensajes sin filtro, dos `canvas_list`) |
| Productos escritorio y móvil | 2 | 92,6 s | ~40 KB (sin leer el «antes», mensajes filtrados, el HTML extraído y buscado con `Grep`) |
