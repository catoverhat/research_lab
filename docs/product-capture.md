# Captura de productos con fotos

Estado: **en revisión** (06/12/2026). Marca cada decisión con ✅ o cámbiala. Primer borrador de Stitch recibido (escritorio). La decisión 9 queda abierta a propósito; la 11 tiene propuesta tras la investigación del 06/12, pendiente de validar Squoosh a fondo.

## Qué resuelve

Crear un producto con el formulario obliga a escribir marca, nombre, tamaño, unidad, precio y, si es comida, la nutrición, de pie en la tienda. La captura lo parte en dos:

1. **En la tienda (la persona):** hace de 1 a 3 fotos de lo que tenga a mano (el producto, su etiqueta, el precio) y las guarda, en el momento o más tarde desde la galería.
2. **Después (el agente):** en Productos, un aviso dice cuántas capturas esperan. La persona lanza al agente, que las procesa **una a una**: lee las fotos, propone el producto y su precio, completa con la persona lo que las fotos no dicen, guarda y pasa a la siguiente.

No es solo comida: un producto es del núcleo común, no del módulo de alimentos. La nutrición solo aplica a lo que se come. Un producto de limpieza o un abanico tiene marca, nombre, tamaño y precio, y en el futuro, especificaciones técnicas (el módulo Compras, ver [architecture.md](architecture.md)).

La app no reconoce nada por sí sola, porque la integración con IA es de la fase 5. Las fotos las lee el agente fuera de la app, como ya hace con las importaciones.

## Casos reales (06/12/2026)

| Caso | Fotos | Qué sale de ellas | Qué falta |
|---|---|---|---|
| **Completo:** Mandul Lemon Bites | Frente, etiqueta nutricional y etiqueta de la góndola | Marca, nombre y 200 g; nutrición por pieza de 25 g; precio habitual RD$199.95 y rebaja a RD$99.95 (del 13/11 al 31/12/2026); código de barras 8423915015655; Nacional | Nada |
| **Solo precio:** queso Don Bernardo Manchego Bronce, de la charcutería | La etiqueta del paquete y la de la góndola. No hay frente ni etiqueta nutricional | RD$1,099.95 por libra y rebaja a RD$549.95 (del 04/12 al 11/12/2026); el paquete: 0.33 lb por RD$362.98; Nacional | La nutrición: se busca o se pregunta. Se vende al peso: el producto es la libra (453.6 g), como Munné 16 oz |

Conclusiones para el diseño: los huecos no pueden tener un significado fijo (decisión 2), el precio suele traer la rebaja y sus fechas (va en notas, como en las importaciones), y la etiqueta de la góndola trae el código de barras, que sirve para reconocer un producto que ya existe.

## Dónde vive cada cosa

- **Las fotos**, en un bucket privado de Supabase Storage solo para esto, `product-captures`, una carpeta por captura: `<usuario>/<captura-id>/foto-1.jpg` (hasta `foto-3`). La carpeta no cambia nunca.
- **El estado**, en una tabla, `product_captures`, una fila por captura: el registro que se filtra y que alimenta el aviso.

| Estado (`status`) | En la app | Qué significa |
|---|---|---|
| `uploading` | Subiendo, o **Incompleta** si lleva así más de una hora | La fila existe y las fotos están subiendo. Si se queda así, la subida no terminó: «Reintentar» o «Borrar». |
| `pending` | **Pendiente** | Fotos subidas, esperando al agente. |
| `processed` | **Procesada**, con el enlace al producto | El producto y su precio están guardados. |
| `needs_review` | **Por revisar**, con lo que falta | Las fotos no se leen (borrosas, cortadas, con reflejos): mirarla a mano o repetir la foto. |
| `discarded` | **Descartada**, con el motivo | No va a ser un producto (repetida, equivocada). |

Supabase ya guarda una fila por archivo en `storage.objects` (nombre, tamaño, tipo y fecha) y tiene registros técnicos (en el plan gratuito, de un día), pero ninguno sabe qué es una captura ni si se procesó. Por eso hace falta la tabla.

Lo que se pierde se ve de dos formas: una captura en `uploading` que no avanza (la subida falló) y una carpeta del bucket sin fila (se subió a mano desde el panel). El agente las lista antes de empezar.

## Flujo

```text
Productos → «Capturar con fotos» → /products/capture
  Foto 1 (obligatoria) · Foto 2 · Foto 3: de la cámara o de la galería. Nada se sube todavía.
  Nombre (opcional) · Proveedor (opcional) · Nota (opcional)
  «Guardar captura» → fila nueva (Producto 13) → suben las fotos → la captura pasa a Pendiente
  Si falla: «No se pudo guardar», las fotos siguen en el formulario, «Reintentar»

Productos → aviso «3 capturas pendientes · Ver» → /products/captures (filtrable por estado)
Claude Code → /capturas → una captura cada vez: descarga sus fotos → propone → confirmas
  → guarda producto, precio (y nutrición si es comida) y marca la captura, todo junto → siguiente
```

## Secuencia

```mermaid
sequenceDiagram
    autonumber
    actor P as Persona
    participant A as App
    participant S as Bucket product-captures
    participant B as Base
    actor C as Agente (/capturas en Claude Code)

    Note over P,B: Capturar: en la tienda, o después desde la galería
    P->>A: Elige de 1 a 3 fotos y, si quiere, nombre, proveedor y nota
    Note right of A: Las fotos se quedan en el navegador: no sube nada todavía
    P->>A: «Guardar captura»
    A->>B: Crea la captura (uploading): la base le da el número, Producto 13
    A->>S: Sube las fotos a <usuario>/<captura-id>/
    A->>B: Pasa la captura a pending, con el número de fotos
    alt Todo subió
        A-->>P: «Guardado como Producto 13» · «Capturar otro»
    else Algo falló
        A-->>P: «No se pudo guardar» · «Reintentar» (la captura sigue en uploading)
    end

    Note over P,C: Procesar: cuando la persona quiera
    P->>A: Abre Productos
    A->>B: ¿Cuántas capturas pendientes o incompletas?
    A-->>P: «3 capturas pendientes · Ver»
    P->>C: /capturas
    C->>B: Lista las pendientes (y las incompletas o sin fila, para avisar)
    loop Una captura cada vez
        C->>S: Descarga solo sus fotos (copia de trabajo, ignorada por git)
        C->>B: ¿Existe ya el producto? (código de barras, o marca, nombre y tamaño)
        C-->>P: Propuesta: producto y precio; nutrición si es comida; lo que falta
        P->>C: Confirma, corrige, completa o la deja para revisar
        C->>B: Una transacción: producto, precio y nutrición, y la captura a processed (solo si sigue en pending)
        Note right of C: Primero en seco y después en hosted, con aprobación
        C->>C: Borra la copia de trabajo
    end
    C-->>P: Resumen: procesadas, por revisar y descartadas
```

## Cómo se procesa

**Cómo se lanza.** En Claude Code, dentro del repositorio, con `/capturas`: una skill del proyecto (`.claude/skills/capturas/`) con los pasos de abajo, para que el agente los siga igual cada vez. El aviso de Productos lo recuerda. Un botón en la app que lanzara al agente sería integración con IA (fase 5) y necesitaría credenciales en el servidor: queda para entonces.

**Una captura cada vez.** El agente no descarga todo: toma la siguiente pendiente, descarga solo sus fotos, la cierra y pasa a la otra. Se puede parar en cualquier momento («para»): lo que no se tocó sigue pendiente.

Por cada captura:

1. **Lee** qué muestra cada foto: el producto, una etiqueta (nutricional o técnica) o un precio. Todas las fotos de una captura son del mismo producto (decidido por el usuario el 14/12/2026): no hay que comprobar que la etiqueta de la góndola o su código de barras corresponden al paquete.
2. **Busca** si el producto ya existe, por código de barras o por marca, nombre y tamaño. Si existe, solo añade el precio.
3. **Propone**, en una tabla:
   - el producto: marca, nombre, tamaño, unidad y código de barras; el ingrediente solo si es comida. Lo que se vende al peso es el producto por libra (453.6 g), como Munné 16 oz;
   - el precio: el habitual. La rebaja, con sus fechas, va en notas, como en las importaciones. El proveedor y la fecha salen de la etiqueta si los trae; si no, de la captura;
   - si es comida, la nutrición de la etiqueta. Si no hay o no se lee, la busca siguiendo el orden de siempre y dice de dónde sale, o la deja para la persona.
   Lo que no se lee queda `null`, nunca inventado.
4. **Espera** la confirmación. La persona puede corregir, completar, mandarla a revisar o descartarla.
5. **Guarda** en una sola transacción, como la persona (por RLS): el producto, el precio, la nutrición y el estado de la captura. Primero en seco y después en hosted, con aprobación.
6. **Borra** la copia de trabajo y pasa a la siguiente.

**Por qué no se procesa dos veces.** La regla vive en la base: la transacción solo cambia una captura que siga en `pending` y, si no la encuentra, no guarda nada; una captura procesada o descartada no vuelve a `pending`. Que un mismo producto se capture dos veces (otro día, otra tienda) no es un error: es otro precio del mismo producto, y la clave única de `products` (marca, nombre, tamaño y unidad) impide duplicarlo.

## Decisiones

| # | Decisión | Propuesta | Por qué | ✅ |
|---|---|---|---|---|
| 1 | ¿Modal o página? | **Página** `/products/capture`, con el botón «Capturar con fotos» en Productos | En el móvil, al abrir la cámara el sistema puede descargar la pestaña; una página se recupera, un modal pierde lo que tenía. Además se puede guardar como acceso directo en la pantalla de inicio. | |
| 2 | Fotos | **3 huecos iguales** (Foto 1, 2 y 3), sin significado fijo. Mínimo 1. Una ayuda dice qué sirve: el producto, su etiqueta y el precio | No siempre hay frente ni etiqueta: de un queso al corte solo hay etiquetas de precio. El agente reconoce qué muestra cada foto. | |
| 3 | Cámara o galería | **Dos botones por hueco vacío** (decidido por el usuario el 06/12/2026): «Cámara» (`capture="environment"`, abre la cámara trasera) y «Galería» (sin `capture`). Tocar una foto ya puesta la cambia desde la galería | La persona elige siempre, sin depender del navegador. Un solo `<input accept="image/*">` dejaba la decisión al móvil: desde Android 14, Chrome y Edge abren el selector de fotos, que no tiene cámara (probado en la app el 06/12/2026; [AddPipe](https://blog.addpipe.com/html-file-input-accept-video-camera-option-is-missing-android-14-15/), julio de 2025). Los trucos en `accept` (`android/allowCamera`, añadir `text/plain`) no son estándar, dejan elegir archivos que no son fotos y pueden dejar de funcionar. Con `capture="environment"`, Chrome 151 en Android 16 abre la cámara ([prueba de agosto de 2026](https://gist.github.com/danawoodman/4788404bc620d5392d111dba98c73873)). Así se pueden hacer las fotos en la tienda y crear las capturas después, desde la galería. | ✅ |
| 4 | Nombre | Opcional, solo para reconocerla. Sin nombre, **«Producto N»**: un número por persona que asigna la base, como las claves de proyecto | El nombre no evita duplicados: eso lo hacen la base (una captura se procesa una vez) y la clave única de `products` (ver «Por qué no se procesa dos veces»). | |
| 5 | Proveedor y fecha | Proveedor opcional (con las sugerencias de siempre). La fecha es la de la captura | El precio necesita proveedor y fecha. Las etiquetas de Nacional llevan el logo y el precio, pero no todas las tiendas. | |
| 6 | Dónde van las fotos | **Bucket privado `product-captures`**, solo para capturas, con RLS por la carpeta del usuario (como `attachments`), archivos de hasta 10 MB, solo fotos (también HEIC, el formato del iPhone). Una carpeta por captura, que no se mueve | Un sitio para todas las fotos de capturas, aparte de los adjuntos. El estado va en la tabla, así que mover carpetas no hace falta. | |
| 7 | Registro | **Tabla `product_captures`**: número, nombre, proveedor, nota, número de fotos, estado (los cinco de arriba), producto creado, lo que falta o el motivo, y fechas. Con RLS, como todas | Para filtrar lo pendiente, lo incompleto y lo perdido, y para el aviso. Supabase registra los archivos, no las capturas. La regla de no procesar dos veces vive aquí. | |
| 8 | Subida | **Primero las fotos, después la subida.** Elegir una foto no sube nada. «Guardar captura» crea la fila, sube las fotos directo al bucket y pasa la captura a `pending`. Si algo falla, un solo mensaje, las fotos siguen en el formulario y «Reintentar» vuelve a subir | Sin subidas a medias mientras se hacen las fotos. Directo al bucket porque una foto de móvil pesa 3-6 MB y una Server Action admite 1 MB. La fila va primero para que una subida que falla se vea (Incompleta) en vez de perderse. | |
| 9 | Conservación | **Abierta: se habla más adelante.** Punto de partida: 1 año para las fotos de capturas procesadas o descartadas; la fila se queda como registro | Borrar en Storage se hace con su API (borrar la fila de `storage.objects` no borra el archivo). | |
| 10 | Aviso y lista | En Productos, un **aviso** con lo pendiente («3 capturas pendientes · 1 incompleta · Ver») que lleva a **`/products/captures`**: la lista de la tabla, filtrable por estado, con el enlace al producto de las procesadas | El 7 es dónde se guarda el estado; el 10 es la pantalla que lo muestra. Sin pendientes, no hay aviso. | |
| 11 | Peso de las fotos | **Reducir en el navegador antes de subir, sin librerías:** el lado largo a 2048 px como máximo y JPEG de calidad 0,8. Si la foto no se puede leer (HEIC fuera de Safari) o no sale más pequeña, sube la original. Detalle en «Reducir las fotos». **Pendiente:** validar Squoosh a fondo antes de cerrarla | Menos espacio en el bucket y menos datos con mala cobertura. Las fotos del 06/12 llegaron a 1600 px y todas las etiquetas se leían. | |
| 12 | No solo comida | La captura es del núcleo (productos), no del módulo de alimentos. Ingrediente y nutrición solo si es comida; para lo demás, marca, nombre, tamaño, código de barras y precio | El proyecto investiga también herramientas y, en el futuro, compras. | |

## Reducir las fotos (investigación, 06/12/2026)

**Qué hace shots-bar.** Reduce en el servidor con `sharp` (`src/lib/utils/compressImage.ts`): JPEG con mozjpeg o WebP a calidad 75, sin cambiar el tamaño, y un HEIC pasa tal cual. Aquí no sirve: la foto tendría que subir entera antes de reducirse, que es justo lo que se quiere evitar en la tienda, y una Server Action admite 1 MB. Sí se aprovecha su calidad (75-80).

**Propuesta, en el navegador y sin librerías** (unas 20 líneas):

1. Leer la foto con `createImageBitmap(archivo, { imageOrientation: "from-image" })`, que la endereza según su EXIF.
2. Dibujarla en un canvas con el lado largo a 2048 px como máximo (si ya es más pequeña, no se agranda).
3. `canvas.toBlob(..., "image/jpeg", 0.8)`, y comprobar que el resultado es `image/jpeg`: si el navegador no sabe codificar lo pedido, devuelve un PNG sin avisar.
4. Si no se puede leer o no sale más pequeña, subir la original (el bucket admite HEIC y 10 MB).

**Por qué así:**

- **JPEG, no WebP ni AVIF.** WebP pesaría algo menos, pero Safari (todo navegador del iPhone) no lo codifica desde un canvas y devuelve un PNG más pesado. Codificar AVIF desde un canvas no es fiable en ningún navegador.
- **El HEIC del iPhone.** Con `accept="image/*"` (sin añadir `image/heic`, que hace que Safari convierta también los JPEG a HEIC), Safari entrega la foto y sabe leerla. Chrome y Firefox no leen HEIC: si alguien sube un HEIC desde el escritorio, va la original, y el agente tendrá que convertirla al descargarla (por comprobar con qué herramienta).
- **La orientación.** Los navegadores no tratan igual el EXIF al dibujar en un canvas, sobre todo Safari: hay que probarlo en el móvil de verdad, no solo en la e2e.
- **Privacidad, de regalo.** Volver a codificar en un canvas descarta los metadatos, también la ubicación GPS que el móvil guarda en la foto. Por comprobar en un archivo subido.
- **El tamaño.** Las fotos del 06/12 llegaron a 1600 px por el lado largo y se leía todo (la tabla nutricional, los precios y los códigos de barras). 2048 px deja margen para la letra pequeña de los ingredientes. Peso esperado: de 0,3 a 0,8 MB por foto, frente a 3-6 MB sin reducir (estimado: medirlo con fotos reales).
- **Librerías, descartadas.** `browser-image-compression` figura como inactiva (última versión hace más de dos años). `compressorjs` está mantenida y endereza por EXIF, pero añade una dependencia para lo que hacen 20 líneas, y la fase actual no la necesita.

**Squoosh.** [squoosh.app](https://squoosh.app/) es la app de Google para comprimir imágenes en el navegador, con los codecs de verdad compilados a WebAssembly: MozJPEG, libwebp y libavif, y un redimensionado de más calidad que el del canvas. Lo que se puede usar desde otra app:

- **Sus librerías de Google, no.** `@squoosh/lib` y `@squoosh/cli` dicen en su README que ya no se mantienen. El repositorio de la app tiene su último commit de código el 19/08/2024.
- **jSquash** (`jamsinclair/jSquash`) empaqueta esos codecs para el navegador y los Web Workers: `@jsquash/jpeg` (MozJPEG, versión 1.6.0 de mayo de 2025, 518 KB sin comprimir), `@jsquash/webp` (1.5.0, agosto de 2025, 893 KB) y `@jsquash/resize` (2.1.1, enero de 2026, 247 KB). Un solo mantenedor; último commit el 05/01/2026. Su README no habla de Next.js, de Safari ni de HEIC, y los paquetes son solo ESM.
- **Qué ganaría.** MozJPEG da un JPEG en torno a un 5 % más pequeño de media (dato de Mozilla, de 2014). Lo que más ahorraría es WebP, que con jSquash sí funciona en el iPhone, porque no depende del canvas de Safari (de un 25 % a un 35 % menos que JPEG, según fuentes secundarias).
- **Qué cuesta.** Una dependencia de un solo mantenedor, unos cientos de KB de WebAssembly que el móvil descarga la primera vez, con datos y en la tienda, más tiempo de proceso por foto (MozJPEG comprime más a cambio de ser más lento), y configurar el bundler. Y seguiría haciendo falta `createImageBitmap` para leer la foto y enderezarla: jSquash no lee HEIC.

**Conclusión: el MVP se queda con el canvas.** De 3-6 MB a unos 0,3-0,8 MB ya es la mayor parte del ahorro; Squoosh quitaría un poco más de lo que queda. Squoosh sirve ahora como **banco de pruebas**: con una foto real de una etiqueta, comparar en squoosh.app (procesa en el propio navegador; la foto no sale del equipo) el JPEG del navegador a 2048 px y 0,8 frente a MozJPEG y WebP a calidad 75, y elegir la calidad con pruebas en vez de a ojo. Si después las fotos reducidas pesan más de 1 MB de media, se prueba `@jsquash/webp` en un Web Worker.

**Pendiente: validar Squoosh más a fondo** (pedido el 06/12/2026). Lo de arriba sale de sus páginas, de npm y de GitHub, sin probar nada. Falta:

- comparar en squoosh.app, con 3-4 fotos reales (una etiqueta nutricional, una de góndola, una de charcutería), el JPEG del navegador frente a MozJPEG y WebP: peso y si la letra pequeña se sigue leyendo;
- medir cuánto pesa de verdad el WebAssembly de `@jsquash/jpeg` y `@jsquash/webp` comprimido, como lo descargaría el móvil, y cuánto tarda en reducir una foto en un móvil normal;
- comprobar que funciona en Safari del iPhone y en Chrome de Android, y cómo se integra en Next.js (Turbopack o webpack, Web Worker);
- revisar si jSquash sigue mantenido cuando se decida (un solo mantenedor).

Con eso se decide si el MVP se queda con el canvas o pasa a Squoosh.

Fuentes: [caniuse: WebP en `toDataURL`](https://caniuse.com/mdn-api_htmlcanvaselement_todataurl_type_parameter_webp), [WebKit bug 226950](https://bugs.webkit.org/show_bug.cgi?id=226950) (Safari no exporta WebP desde un canvas), [Mozilla bug 1821907](https://bugzilla.mozilla.org/show_bug.cgi?id=1821907) (AVIF en `toBlob`), [`toBlob` devuelve PNG sin avisar](https://dev.to/dailytechid/canvastoblob-can-silently-hand-you-back-a-png-when-it-cant-encode-what-you-asked-for-4blo), [WebKit bug 303803](https://bugs.webkit.org/show_bug.cgi?id=303803) (Safari y `image/heic` en `accept`), [HEIC solo se lee en Safari](https://dev.to/forze-dev/why-heic-breaks-websites-and-how-i-built-a-browser-only-converter-to-fix-it-gp0), [caniuse: `imageOrientation: from-image`](https://caniuse.com/mdn-api_createimagebitmap_options_imageorientation_parameter_from-image), [WebKit bug 237895](https://bugs.webkit.org/show_bug.cgi?id=237895) (orientación en Safari), [Snyk: browser-image-compression](https://security.snyk.io/package/npm/browser-image-compression), [compressorjs](https://github.com/fengyuanchen/compressorjs), [Squoosh](https://github.com/GoogleChromeLabs/squoosh), [@squoosh/lib, sin mantenimiento](https://npmjs.com/package/@squoosh/lib), [jSquash](https://github.com/jamsinclair/jSquash), [Mozilla: mozjpeg](https://hacks.mozilla.org/2014/08/using-mozjpeg-to-create-efficient-jpegs/). Las versiones y fechas de jSquash salen del registro de npm y de la API de GitHub (06/12/2026). Las fuentes de terceros (blogs, Snyk) se tomaron como orientación; lo que importa se comprueba en el móvil.

## Construido (06/12/2026)

- **Página** `/products/capture` (`src/core/products/capture-form.tsx`): los tres huecos, la reducción en el navegador (`capture-photo.ts`), los campos opcionales y el guardado. «Guardar captura» crea la captura (`startCapture`), sube las fotos directo al bucket y la cierra (`finishCapture`), que cuenta las fotos que hay en el bucket, no las que dice el navegador. Sin foto, el botón espera y dice «Falta una foto».
- **Lista** `/products/captures`, filtrable por estado, con «Borrar» (fotos y fila) en las no procesadas.
- **En Productos**, el botón «Capturar con fotos» y el aviso de lo pendiente.
- **Local:** Storage arranca con `pnpm supabase:start`.
- **Pruebas:** unitarias de la reducción, los estados y el aviso; la e2e `captures.spec.ts` recorre el flujo entero, con una foto del tamaño de una de móvil generada en el navegador.
- **Skill** `/capturas` (`.claude/skills/capturas/`, 14/12/2026): los pasos de «Cómo se procesa» con sus comandos, y `pendientes.sql`, que lista lo pendiente y lo perdido. Se escribió tras procesar a mano los Productos 2 a 4.

**Falta:** las miniaturas en la lista, la conservación (9), validar Squoosh (11) y probar en el móvil de verdad que las fotos salen derechas y sin la ubicación GPS. Que una captura procesada no se borre lo impide hoy la app; si debe protegerlo la base, va en una migración.

## MVP y qué queda fuera

**MVP:** la tabla y el bucket (6, 7), la página de captura (1-5, 8) con la reducción de las fotos (11), el aviso y la lista (10) y la skill `/capturas`. La reducción entra en el MVP porque son unas 20 líneas y, sin ella, las primeras capturas subirían a tamaño completo.
**Después:** conservación (9), borrar una incompleta o descartar desde la lista (Stitch ya lo dibuja), ver las fotos en la ficha del producto.
**Fuera:** reconocimiento en la app (fase 5), recortar o editar fotos, más de 3 fotos por captura.

## Lo que cambia en el proyecto

- **Base:** una migración con la tabla `product_captures` (RLS, grants, una política por operación, índices, el número por la base) y las reglas de estado en la base, más el bucket `product-captures` y sus 4 políticas. Tests pgTAP antes, viéndolos fallar. **Hecho (06/12/2026):** `20261207000308_product_captures.sql` y `supabase/tests/product_captures.sql` (31 tests), aplicada en local; falta el commit y subirla a hosted.
- **Local:** `pnpm supabase:start` hoy excluye Storage. Hay que quitar `-x storage-api` del script (CLAUDE.md lo pide cuando la app use un servicio excluido). imgproxy sigue fuera.
- **App:** en `src/core/products/`, el esquema y las acciones de la captura, las lecturas en `data.ts`, la página de captura y la lista. El formulario es un componente de cliente: necesita la sesión para subir y las miniaturas.
- **Agente:** la skill `.claude/skills/capturas/`.
- **E2E:** subir una imagen de prueba, ver «Guardado como Producto N», el aviso y la captura en la lista; capturas de escritorio, móvil y oscuro.
- **Hosted:** la migración pasa por el flujo de siempre (commit, `db push` en seco, tu aprobación, push).

## Prompt para Stitch

**Borrador 1 (06/12/2026, escritorio y móvil).** Se queda: las migas de pan, los tres campos opcionales con la ayuda «Si lo dejas vacío, se guarda como Producto 13», y el botón desactivado con su ayuda al lado. Hay que cambiar:

- Los huecos tienen significado fijo (Frente, Reverso, Precio) y una descripción cada uno: contradice la decisión 2.
- Las insignias «Obligatoria» y «Opcional» sobran: basta con «al menos una foto», que ya dice el botón desactivado. Además, una insignia (Obligatoria) y un texto (Opcional) no son lo mismo.
- En el móvil, los tres huecos apilados empujan «Guardar captura» por debajo del pliegue. Tres cuadrados en fila caben en 390 px y lo suben.
- «Tomar foto» y «Falta la foto del frente»: decisión 3 (también la galería) y decisión 2.
- El subtítulo es distinto en escritorio y en móvil.
- Faltan los estados: con fotos, preparando, guardando, error y guardada. También faltan el aviso en Productos y la pantalla Capturas.

Este prompt lo corrige. **Borrador 2 recibido** (06/12/2026), con las 11 pantallas en `design/stitch/`.

```text
Ajusta la pantalla «Capturar producto» (escritorio y móvil, 390 px) y añade el aviso y la lista de capturas. Mantén el sistema visual, las migas de pan, los tres campos opcionales y el botón desactivado con su ayuda al lado. Los productos no son solo comida: también limpieza, herramientas o aparatos.

«CAPTURAR PRODUCTO», CAMBIOS
- Subtítulo, igual en escritorio y móvil: «Guarda las fotos ahora; el producto se registra después.»
- Los tres huecos son iguales: «Foto 1», «Foto 2» y «Foto 3», sin título fijo, sin descripción por hueco y sin insignias «Obligatoria» u «Opcional». A veces solo hay fotos del precio (un queso al corte no tiene frente ni etiqueta).
- Encima de los huecos, una sola ayuda: «De 1 a 3 fotos: el producto, su etiqueta o el precio, lo que tengas».
- Los tres huecos son cuadrados en una fila, también en el móvil (unos 105 px de lado a 390 px), para que los campos y «Guardar captura» se vean sin desplazarse.
- Hueco vacío: dos botones, uno encima del otro y a todo el ancho del hueco: «Cámara» (icono de cámara, abre la cámara) y «Galería» (icono de imágenes, elige una foto ya hecha: se pueden hacer antes y subir después). En Android, un solo botón no deja elegir: Chrome abre la galería sin ofrecer la cámara.
- Elegir una foto no sube nada: el móvil la reduce para que pese menos. Mientras, el hueco muestra «Preparando…» (un momento).
- Hueco con foto: la miniatura recortada al cuadrado y, debajo, su peso en pequeño («0,4 MB»). Tocar la miniatura la cambia; un botón «Quitar» la quita (icono de papelera con nombre accesible, objetivo de 44 px). Si no se pudo reducir: «Sin reducir · 3,8 MB», en gris; se sube igual.
- «Guardar captura» está desactivado hasta que haya una foto, con la ayuda «Falta una foto». Con fotos, la ayuda pasa a «Se subirán 1,2 MB». En el móvil, el botón va a todo el ancho.
- Al pulsar «Guardar captura» se suben todas juntas: el botón muestra «Guardando…» y se desactiva. No hay progreso por foto.
- Si falla: un solo aviso, «No se pudo guardar. Revisa la conexión.», con «Reintentar»; las fotos siguen en los huecos.
- Al terminar: «Guardado como Producto 13» y «Capturar otro», que vacía el formulario.

ESTADOS, CADA UNO COMO PANTALLA APARTE (en móvil; en escritorio basta con la vacía y la de con fotos)
1. Vacía.
2. Con fotos: una lista («0,4 MB»), otra «Preparando…» y una «Sin reducir · 3,8 MB».
3. Guardando.
4. Error, con «Reintentar».
5. Guardada, con «Capturar otro».

AVISO EN «PRODUCTOS»
- Arriba de la lista, solo si hay algo: «3 capturas pendientes · 1 incompleta» y el enlace «Ver capturas». Informativo, no de error.
- Junto a «Nuevo producto», un botón secundario «Capturar con fotos».

PANTALLA «CAPTURAS» (escritorio y móvil)
- Migas de pan: Productos › Capturas.
- Filtro por estado, con su recuento: Todas, Pendientes, Incompletas, Por revisar, Procesadas y Descartadas.
- Tabla: Captura («Producto 13» o su nombre), Fotos (miniaturas pequeñas, de 1 a 3), Proveedor, Fecha («06/12/2026»), Estado en insignia de texto (Pendiente neutra, Incompleta advertencia, Por revisar advertencia, Procesada éxito, Descartada neutra) y Resultado: el enlace al producto, lo que falta o el motivo.
- En una incompleta: «Reintentar» no aplica aquí (las fotos están en el móvil que la empezó); solo «Borrar».
- Móvil: una tarjeta por captura.
- Estado vacío por filtro: «No hay capturas pendientes».

FUERA DE ALCANCE
Reconocimiento automático, IA o chat; procesar desde la app; recortar, girar o editar fotos; más de 3 fotos; cifras que no vengan de los datos registrados.
```
