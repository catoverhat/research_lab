# Kit para Google Stitch

Para rediseñar la interfaz de Research Lab con [Google Stitch](https://stitch.withgoogle.com) (fase 4b). Solo texto: no hace falta subir capturas ni datos reales. Todos los ejemplos son inventados y de temas distintos, para que el diseño sirva a cualquier investigación.

**Estado (01/12/2026):** rondas 1 y 2 recibidas y verificadas (secciones 5 y 6), y el diseño aplicado a la app y publicado (sección 7). **Ronda 3 (03/12/2026):** módulo de herramientas, recibida, verificada y aplicada (sección 8). **Ronda 4 (05/12/2026):** lista de productos, recibida, verificada y aplicada (sección 9). **Ronda 5 (06/12/2026):** ficha de producto, recibida, verificada y aplicada; falta que Stitch recoja lo que la app hace distinto (sección 10). **Ronda 6 (06/12/2026):** captura de productos, recibida, verificada y aplicada (sección 11).

## Cómo usarlo

1. En Stitch, crea un proyecto **web** y pega el **prompt base** (sección 1).
2. Pega los **prompts de pantalla** (sección 2) de uno en uno, en ese orden. Empieza por el informe de experimento: es la pantalla que más exige al sistema visual.
3. Itera con cambios pequeños, uno por mensaje («más contraste en las tablas», «menos espacio entre filas»). Si Stitch propone algo fuera de alcance, usa la sección 3.
4. Cuando te guste, **exporta el `DESIGN.md`** del proyecto. Si puedes, exporta también el HTML de 2 o 3 pantallas, solo como referencia visual.
5. Guárdalo en `docs/design/DESIGN.md` y el HTML de cada pantalla en `docs/design/stitch/` (o pásamelo). Yo lo valido con el linter de Google (`@google/design.md`), lo ajusto a las reglas del glosario y lo aplico a los estilos y componentes compartidos. Así cambian todas las pantallas a la vez, sin tocar la lógica.

---

## 1. Prompt base

```text
Diseña el sistema visual y las pantallas de «Research Lab», una aplicación web para investigar y decidir con evidencia.

QUÉ ES
Una persona organiza su investigación en proyectos. En cada proyecto registra productos y sus precios a lo largo del tiempo, prepara versiones de una receta (v1, v2…), las pone a prueba en experimentos, puntúa los resultados y escribe conclusiones con un nivel de evidencia. Hoy tiene un módulo de alimentos (recetas, nutrición, evaluación sensorial). Más adelante tendrá otros, como uno de compras para comparar, por ejemplo, electrodomésticos por precio y características. El diseño debe servir para cualquier tema: no lo ilustres con un producto concreto.

QUIÉN LA USA
Una persona investigadora con sesión iniciada; no hay registro público ni varios usuarios. Trabaja sobre todo en escritorio, y en el móvil registra datos al momento (en la cocina, en la tienda).

IDIOMA Y FORMATO
Toda la interfaz en español de República Dominicana. Fechas dd/mm/aaaa. Moneda RD$ con dos decimales (RD$1,234.50). Unidades g, ml y ud.

DIRECCIÓN VISUAL
Un cuaderno de laboratorio moderno: sobrio, preciso y legible, con aire de informe científico. Tablas densas pero respirables, formularios claros, cifras alineadas con números tabulares. Un color de acento para las acciones y neutros para la estructura. Sin degradados decorativos, ilustraciones ni fotos de stock. Modo claro primero; propone también el modo oscuro. El informe de experimento se imprime o se guarda en PDF: debe verse bien en papel y en blanco y negro.

REGLAS DE DATOS QUE EL DISEÑO DEBE MOSTRAR, NO ESCONDER
- Lo desconocido se muestra como «—», nunca como 0.
- Un total incompleto se marca: «RD$88.26 · faltan 2 precios».
- Las diferencias llevan signo y porcentaje: «+1.5 (+25%)», «−RD$20.89 (−19%)».
- «Mejor» o «peor» solo cuando los datos alcanzan: flecha, palabra y color a la vez. Si no alcanzan, la diferencia va en gris, neutra.
- Los estados van en insignias de texto, nunca solo con color:
  experimento (Planificado, Realizado, Fallido, Cancelado); receta (Borrador, Propuesta, Probada, Validada, Descartada); hipótesis (Pendiente, En prueba, Respaldada, Refutada, Inconclusa); evidencia (Confirmado, Preliminar, Anecdótico); proyecto (Planificado, Activo, En pausa, Terminado, Archivado).
- Lo registrado no se reescribe: los precios solo se añaden; una receta ya probada queda congelada y se crea una versión nueva; un experimento realizado no vuelve a planificado. El diseño lo explica con un aviso, sin botones que no se puedan usar.
- Borrar pide confirmación y va aparte, en una zona de peligro al final.

GRÁFICAS (mantén su forma; puedes proponer la paleta)
- Escala de puntos 0-10 por atributo: punto = media, línea fina = rango de notas, punto claro = referencia, unido al punto actual.
- Barras horizontales agrupadas para comparar hasta 4 experimentos, con leyenda.
- Línea en escalones para precios en el tiempo, una serie por proveedor.
Cada gráfica va acompañada de su tabla con los mismos datos. Nunca doble eje. Colores distinguibles con daltonismo; el texto de leyendas y etiquetas va en color de texto, no en el color de la serie.

ACCESIBILIDAD (WCAG 2.2 AA)
Contraste suficiente, foco visible, etiquetas siempre visibles (no solo placeholder), una línea de ayuda bajo el campo cuando haga falta, errores junto al campo y un aviso arriba, objetivos táctiles de 44 px en móvil, todo usable con teclado.

NAVEGACIÓN
Barra superior: Proyectos, Productos, Cuenta y Salir. Migas de pan: Proyecto › Receta › Experimento. Un enlace «Saltar al contenido».

EJEMPLOS (datos inventados; úsalos en lugar de lorem ipsum)
- Proyecto «Pan de masa madre más esponjoso»: recetas P1 v1 y P1 v2; hipótesis «Más hidratación da una miga más abierta».
- Proyecto «Cold brew en casa: molienda y tiempo de reposo».
- Producto «Harina de trigo todo uso 2 kg», con precios de dos supermercados en fechas distintas.
- Proyecto futuro del módulo de compras: «Elegir una freidora de aire».
```

---

## 2. Prompts de pantalla

### 2.1 Informe de experimento

```text
Pantalla: Informe de experimento. Es la pantalla principal del sistema y debe parecer un informe de laboratorio profesional, legible en pantalla e impreso.

Cabecera: etiqueta pequeña «Informe de experimento», título «P1 v2 · 27/11/2026» con la insignia «Realizado», el nombre de la receta («Hidratación al 75%») y «Proyecto: Pan de masa madre más esponjoso». Acciones: «Comparar» e «Imprimir».

Cuatro cifras clave en tarjetas:
- Nota global «7.5 / 10», detalle «2 evaluaciones · desv. 0.71», y «▲ +1.5 vs referencia» en gris (neutro: la referencia solo tiene una evaluación).
- Coste por ración «RD$18.40», «Precios del 27/11/2026», y «▼ RD$1.10 vs referencia» como mejora (flecha, palabra y color).
- Evaluadores «2», «8 notas registradas».
- Referencia «P1 v1», «26/10/2026».

Secciones numeradas, cada una en su bloque:
1. Objetivo e hipótesis: la hipótesis destacada como cita.
2. Diseño: «Comparado con P1 v1 · 26/10/2026». Tabla «Qué cambia respecto a la referencia» (Producto, Referencia, Este, Cambio): Agua 350 ml → 375 ml con la insignia «Cambia (+25 ml)»; Harina 500 g y Sal 10 g sin cambio, en gris.
3. Materiales y método: aviso «La composición quedó congelada al registrar el experimento»; tabla de ingredientes con cantidad y notas; «Preparación» y «Condiciones» en texto.
4. Resultados: la escala de puntos 0-10 (Global, Apariencia, Aroma, Acidez) con la referencia; debajo, su tabla (Atributo, Evaluaciones, Media, Rango, Desv. típica, Referencia, Diferencia «+1.5 (+25%)»); la tabla de notas por evaluador; la tabla de coste (lote, por ración, precios: «Completos» o «faltan 2 precios») y la de nutrición por ración, con «—» donde falta un dato.
5. Observaciones.
6. Conclusiones: cada una con su insignia de evidencia («Preliminar») y la frase «Estado actual de la hipótesis: Respaldada».
7. Limitaciones: lista de hechos («Evaluado por 2 personas», «La referencia tiene atributos con una sola evaluación»).

Al final, fuera del informe impreso, el bloque «Registrar datos» con tres paneles plegables: «Registrar evaluación sensorial», «Añadir conclusión» y «Editar datos del experimento» (con «Borrar experimento» en la zona de peligro).
Muestra también la vista de impresión: sin barra de navegación, sin botones ni formularios.
```

### 2.2 Formulario de evaluación sensorial

```text
Pantalla (panel abierto del informe): «Registrar evaluación sensorial».
- Campo «Evaluador», ya relleno con el nombre de la persona usuaria, con ayuda: «Quien prueba y puntúa (no quien preparó la receta). Usa un código, como P1, si la cata es anónima. Si ya evaluó, sustituye su evaluación anterior.»
- Línea: «Notas de 0 a 10, de medio en medio punto. Vacío = no evaluado (no es un 0).»
- Grupo «Agrado: cuánto gusta»: Global («Cuánto gusta en conjunto. 0 = no gusta nada · 10 = gusta muchísimo») y Apariencia.
- Grupo «Intensidad: cuánto se nota», con la nota «Más alto = más, no mejor. No importa si te gusta.»: Sabor, Aroma, Dulzor («0 = nada dulce · 10 = muy dulce»), Amargor, Espesor («Qué tan espeso se siente al probarlo. 0 = muy líquido · 10 = muy espeso»).
- Dos filas «Otro atributo» + «Nota», y «Comentario».
- Botón «Guardar evaluación».
Cada nota se introduce rápido en el móvil: teclado numérico, campos grandes, las anclas 0 y 10 siempre visibles (no en un tooltip).
```

### 2.3 Comparador

```text
Pantalla: Comparar experimentos de un proyecto.
- Arriba, una lista de casillas con los experimentos («P1 v2 · 27/11/2026 · Realizado») y el botón «Comparar». Se eligen 2 o más; la gráfica muestra hasta 4 y un aviso lo dice si hay más.
- «Cifras clave»: tabla con Experimento (enlace), Estado, «Nota global (n = evaluadores)» con valores como «7.5 (n=2, desv. 0.71)» o «6 (n=1)», y «Coste por ración (precios de su fecha)» con «· faltan 1 precio» cuando aplica.
- «Evaluación sensorial»: nota de lectura («Global y Apariencia miden agrado; los demás atributos, intensidad: más alto no significa mejor»), barras horizontales agrupadas por atributo y su tabla.
- «Composición»: matriz producto × experimento; las filas que cambian van en negrita con la insignia «Cambia».
- «Nutrición por ración»: matriz con «—» donde falta un dato y la fila «Ingredientes sin ficha».
Botón «Imprimir».
```

### 2.4 Proyecto

```text
Pantalla: Proyecto «Pan de masa madre más esponjoso» (insignia «Activo»), con objetivo y alcance en texto.
- «Recetas»: tabla con receta (P1 v1, P1 v2), nombre, estado y coste por ración a precios actuales (con «faltan N precios» si aplica). Panel «Nueva receta».
- «Experimentos»: tabla con fecha, receta, estado, coste del lote a precios de su fecha y nota global. Panel «Nuevo experimento» y enlace «Comparar experimentos».
- «Hipótesis y conclusiones»: recuento por estado («Pendiente: 2 · Respaldada: 1»), lista de hipótesis con su insignia, y conclusiones agrupadas por nivel de evidencia, cada una con su hipótesis y el enlace «(ver experimento P1 v2)».
- «Editar proyecto» plegable al final.
```

### 2.5 Receta

```text
Pantalla: Receta «P1 v2 · Hidratación al 75%» (insignia «Probada»).
- Aviso cuando ya tiene experimentos realizados: «Receta congelada: los cambios de composición se hacen en una versión nueva», con el botón «Crear versión nueva». Las notas siguen editables.
- Tabla de ingredientes: producto, cantidad con su unidad (g, ml, ud.) y notas. Formulario «Añadir ingrediente» solo si no está congelada.
- Resumen: raciones y tamaño de ración, coste del lote y por ración a precios actuales («faltan 1 precio» si aplica), nutrición por ración con «—» donde falta un dato.
- «Editar receta» plegable, con «Borrar versión» en la zona de peligro.
```

### 2.6 Productos y precios

```text
Pantalla A: Productos. Tabla con producto (marca, nombre y tamaño: «Harina de trigo todo uso 2 kg»), ingrediente, último precio con su fecha y coste por unidad («RD$0.06 / g»). Panel plegable «Nuevo producto» (marca, nombre, tamaño, unidad, ingrediente).

Pantalla B: Producto «Harina de trigo todo uso 2 kg».
- «Precios»: gráfica de línea en escalones por proveedor (dos supermercados), con la leyenda y «4 observaciones»; debajo, la tabla (Fecha, Precio, Por g, Proveedor, Disponible, Notas).
- Formulario «Añadir precio» (precio, fecha, proveedor, disponible, URL donde se vio, notas) con la ayuda «Los precios no se editan: cada observación es una fila nueva».
- «Editar producto» plegable; si el producto ya tiene precios o está en recetas, el tamaño y la unidad no se cambian (aviso: otra presentación es otro producto).
```

### 2.7 Inicio, entrada y cuenta

```text
Pantalla A: Proyectos (inicio). Lista de proyectos: título, estado y objetivo. Panel «Nuevo proyecto». Estado vacío útil para la primera vez.

Pantalla B: Entrar. Email y contraseña, verificación anti-bots (Cloudflare Turnstile) y el botón secundario «Entrar con passkey». Sin registro público. Mensajes de error claros junto al campo.

Pantalla C: Cuenta. «Sesión iniciada como …», «Tu nombre» (se propone como evaluador) y «Passkeys» (lista, añadir, borrar).
```

---

## 3. Si Stitch se sale del alcance

Pégale lo que corresponda:

```text
Fuera de alcance, no lo incluyas: funciones de IA o chat, varios usuarios o equipos, comentarios, notificaciones, paneles con métricas inventadas, fotos o ilustraciones, y cualquier cifra que no venga de los datos registrados.
```

```text
Mantén las reglas de datos: «—» para lo desconocido, totales parciales marcados, estados en insignias de texto, y la diferencia neutra cuando no hay datos suficientes.
```

```text
No añadas «Borrar proyecto»: los proyectos no se borran. Al añadir un precio no hay campo de presentación ni de tamaño: un producto no cambia de tamaño (otra presentación es otro producto). La fecha se elige con un selector de fecha, no se escribe a mano.
```

## 4. Lo que no hará Stitch (y hago yo)

- Conectar el diseño con la app: los datos, las acciones del servidor, las reglas de la base y la seguridad ya existen y no cambian.
- Validar la paleta de las gráficas con el script de daltonismo y contraste.
- Comprobar que el `DESIGN.md` pasa el linter y aplicarlo a los componentes compartidos, con la revisión de UI/UX y la prueba de punta a punta.

## 5. Ronda 1: recibido (01/12/2026)

En el repositorio:
- [`DESIGN.md`](DESIGN.md): el sistema visual («Cuaderno de laboratorio»): azul cobalto de acento, neutros fríos, Archivo, Commissioner y Spline Sans Mono, modo claro y oscuro.
- [`stitch/`](stitch/): el HTML de 13 pantallas (17 con la ronda 2). Son referencia visual: no se copian a la app.
  - Escritorio: `entrar`, `proyectos`, `proyectos-vacio`, `proyecto`, `receta`, `informe`, `informe-impresion`, `comparador`, `productos`, `producto`, `cuenta`.
  - Móvil: `evaluacion-movil`, `precio-movil`.

Verificado:
- Las 13 pantallas usan exactamente los 88 colores del `DESIGN.md`. No hay scripts propios (solo el cambio de modo y el de imprimir) ni imágenes. Solo dependen de recursos públicos: Tailwind por CDN, Google Fonts y Material Symbols.
- Todas se renderizan sin errores, en claro y en oscuro.
- Linter `@google/design.md` 0.4.0: 0 errores y 2 avisos. Los corrijo al aplicarlo:
  - los colores van anidados en `light`/`dark`, y el formato espera un mapa plano;
  - `motion` no es una sección del formato.
- Paleta de las gráficas (Okabe-Ito): pasa en claro y en oscuro. La pareja verde/rosa queda justa para el daltonismo deutan (ΔE 7.6), así que solo vale con codificación secundaria: leyenda, orden fijo y tabla gemela. Las gráficas ya la tienen.

Al aplicarlo, conservo lo que la app ya hace y Stitch simplificó o inventó:
- Coste y nutrición del informe con columnas de referencia y diferencia; el diseño solo muestra «este».
- La gráfica del comparador muestra los 4 primeros elegidos, no «los 4 más recientes».
- «Ingredientes sin ficha» es un número («1»), no «1 ud».
- Sin «Borrar proyecto» (no existe) y sin el campo «Presentación» al añadir un precio.
- `precio-movil` sirve de modelo para el formulario «Añadir precio» en el móvil, sin el registro aparte ni «Último registro aquí».

## 6. Ronda 2: recibido (01/12/2026)

Los prompts de esta ronda están en el historial de git. Llegaron las 4 pantallas pedidas, en [`stitch/`](stitch/):
- `proyecto-movil`: el patrón del móvil. La barra superior se pliega en un menú (botón con `aria-expanded`), y las tablas pasan a tarjetas apiladas con etiqueta y valor.
- `informe-movil`: el mismo patrón en el informe, ya con las columnas Este, Referencia y Diferencia en coste y nutrición.
- `receta-borrador`: la composición editable con «Quitar», «Añadir ingrediente» con su error de campo y el mensaje «Guardado.».
- `informe-planificado`: sin resultados ni referencia, con el formulario «Editar datos del experimento» completo.

Verificado como en la ronda 1: los mismos 88 colores, los mismos recursos públicos y renderizado sin errores. El único código nuevo abre y cierra el menú móvil.

No vino la carpeta `components/` (era opcional). Al normalizar el `DESIGN.md`, quito esa referencia: los componentes ya están en las pantallas.

Con esto el diseño está completo. El comparador, los productos y la cuenta en el móvil siguen el mismo patrón de tarjetas; no hace falta pedirlos.

## 7. Aplicado (01/12/2026)

- [`DESIGN.md`](DESIGN.md) normalizado al formato (lint: 0 errores, 0 avisos) y llevado a `src/app/globals.css`, la única fuente de los estilos: tokens semánticos con `light-dark()`, la paleta por defecto de Tailwind desactivada, fuentes con `next/font` y el modo claro/oscuro recordado en una cookie.
- **Cabecera en el móvil:** el menú plegable de Stitch (`src/shared/ui/mobile-menu.tsx`): secciones, cuenta, modo claro/oscuro y salir.
- **Tablas en el móvil:** tarjetas apiladas, como en Stitch, en todas las tablas: la celda que identifica la fila es el título y las demás llevan la etiqueta de su columna.
- **Iconos:** de `lucide-react` (2026-12-02, a petición del usuario), todos en `src/shared/ui/icons.tsx`: un SVG por icono, sin cargar la fuente Material Symbols, que pesa más de lo que aporta. Equivalencias con las pantallas de Stitch: `compare_arrows` → `ArrowRightLeft`, `print` → `Printer`, `lock` → `Lock`, `science` → `FlaskConical`.

## 8. Ronda 3: módulo de herramientas (03/12/2026)

Las pantallas del módulo (publicadas el 02/12/2026) eran funcionales, pero no habían pasado por el diseño. Estos prompts se pegaron en el **mismo proyecto de Stitch**, para que reutilizara el sistema visual.

**Recibido**, en [`stitch/`](stitch/): `herramienta-evaluacion`, `herramienta-evaluacion-movil`, `herramienta-evaluacion-planificada`, `proyecto-herramientas` y `proyecto-herramientas-movil`. No vino el inicio con la columna «Tipo» (8.3): sigue el patrón de la lista de proyectos.

**Verificado:**
- Usan los 60 colores del `DESIGN.md`. Hay dos más, `#000000` y `#999999`, pero solo en sus reglas de impresión.
- Los únicos scripts son el de cambiar el modo, el de imprimir y el del menú del móvil. No hay imágenes.
- Los recursos son públicos: Tailwind por CDN y Google Fonts. Además aparece `example.com`, que es el enlace de ejemplo.

**Aplicado:**
- Evaluación: migas, «Imprimir», la pregunta como cita, las 4 cifras clave (`StatTile`), la ficha en dos columnas con el enlace «revisión → revisión anterior · fecha», y los criterios numerados con su resumen.
- Proyecto: migas, insignia de tipo (en los dos módulos), objetivo y alcance con etiqueta, y «(ver evaluación de …)» en las conclusiones.

**No aplicado o distinto, a propósito:**
- «Zona de peligro / Borrar proyecto»: los proyectos no se borran.
- El rótulo «Nombre del proyecto»: la app usa «Título».
- Material Symbols: los iconos salen de `lucide-react`.
- Los estilos de impresión del HTML: la app tiene los suyos.
- En una evaluación planificada, la app sí muestra la ficha, porque tiene ámbito y revisión. La referencia no la dibuja.
- Las migas siguen sin unificarse con las del informe de experimento. Queda para otra ronda.

### 8.0 Contexto del módulo

```text
Añade a Research Lab un segundo módulo: «Herramientas». Mantén el mismo sistema visual (Cuaderno de laboratorio), la navegación y las reglas de datos.

QUÉ ES
La persona investigadora valida herramientas y dependencias antes de usarlas: repositorios de código, paquetes, librerías, aplicaciones, servicios y extensiones para asistentes de programación. Cada validación es una evaluación de una versión concreta (un commit o un número de versión), hecha para un ámbito: global (todo su entorno) o uno de sus repositorios. La evaluación reúne comprobaciones sobre 8 criterios, una recomendación y, aparte, la decisión que toma la persona. Las evaluaciones y comprobaciones se registran fuera de la app: aquí se leen y se decide.

TÉRMINOS (úsalos tal cual)
- Ámbito: «Global» o el nombre de un repositorio. No es lo mismo que el «Alcance» de un proyecto.
- Revisión: el commit o la versión evaluada. Un commit tiene 40 caracteres: en las tablas se abrevia a 7; en la ficha va completo, en monoespaciada, partiendo la línea si no cabe.
- Criterios, siempre en este orden: Licencia, Mantenimiento, Qué instala y dónde, Seguridad, Datos y red, Coste, Solapamiento, Encaje.
- Resultado de una comprobación: A favor, En contra, Bloquea o Sin determinar.
- Base de una comprobación (de dónde sale): Observado, Leído, Deducido o Declarado (lo dice su documentación, sin comprobar).
- Evidencia: una ruta con línea, un commit o un comando, en monoespaciada.
- Recomendación (la del análisis) y Decisión (la de la persona): Adoptar, Adoptar con condiciones, Solo una parte o No adoptar. Pueden no coincidir: son dos cosas distintas.
- Estados de la evaluación: Planificada, Realizada, Cancelada.
- Adopción: lo que la persona usa hoy y dónde. Uso: «Completa» o «En parte».

REGLAS QUE EL DISEÑO DEBE MOSTRAR
- Resultado, recomendación, decisión y estado van en insignias de texto, nunca solo color. Éxito: A favor, Adoptar. Advertencia: En contra, Adoptar con condiciones. Error: Bloquea, No adoptar. Neutro: Solo una parte, Sin determinar.
- Una evaluación incompleta lo dice: «faltan 2 criterios». Un criterio sin comprobaciones aparece igual, con «Sin comprobar».
- «Sin decidir» es un estado, no un dato desconocido. «—» es solo para lo que no se sabe: una licencia desconocida, una fecha de adopción desconocida.
- Una evaluación realizada no se edita: si la herramienta cambia, se hace otra evaluación y se compara con la anterior. Lo único que la persona registra aquí es su decisión.

EJEMPLOS (inventados)
- Proyecto «Elegir dependencias para mis proyectos», de tipo Herramientas.
- «ejemplo/graficas-ligeras»: Librería o paquete, licencia MIT, evaluada en 3f9a1c2 para el repositorio «tienda-web». Recomendación: Adoptar con condiciones. Decisión: Sin decidir.
- «ejemplo/kit-de-revision»: Plugin, licencia —, evaluado en la versión 2.4.0 para el ámbito Global. Recomendación y decisión: No adoptar.
- Repositorios: «tienda-web» y «notas-personales».
```

### 8.1 Evaluación de herramienta (la pantalla principal)

```text
Pantalla: Evaluación de herramienta. Es un informe para decidir: arriba la respuesta, debajo la evidencia. Legible en pantalla e impreso.

Migas de pan: Proyecto «Elegir dependencias para mis proyectos» › Evaluación.
Cabecera: etiqueta pequeña «Evaluación de herramienta», título «ejemplo/graficas-ligeras» con la insignia «Realizada». Debajo: «Librería o paquete · Licencia: MIT · Mantenedor: Ejemplo Labs» y el enlace «Repositorio», externo; indica que se abre en otra pestaña. La pregunta, destacada como cita: «¿Conviene usarla en tienda-web para las gráficas del panel?»

Cuatro cifras clave en tarjetas:
- Recomendación: la insignia «Adoptar con condiciones».
- Decisión: «Sin decidir» (o, cuando la haya, la insignia con su fecha: «Adoptar · 03/12/2026»).
- Comprobaciones: «11», con el detalle «7 a favor · 3 en contra · 1 sin determinar».
- Cobertura: «7 de 8 criterios», con «falta 1 criterio» en advertencia.

Ficha (definiciones en dos columnas): Ámbito «tienda-web»; Revisión «3f9a1c27b8e04d5a9c6e1f2b7d8a0c4e5f6a7b8c» en monoespaciada; Fecha «02/12/2026»; Condiciones «Fijar la versión y revisar el tamaño del paquete antes de cada actualización»; Limitaciones «No se ejecutaron sus pruebas»; Notas «—»; Evaluación anterior: el enlace «3f9a1c2 → 1b2c3d4 · 15/10/2026».

Panel «Decisión»: la decisión actual y, solo en una evaluación realizada, un formulario en línea con el selector «Decisión» («Sin decidir» y las 4 opciones), el selector de fecha «Fecha de la decisión» con la ayuda «La fecha solo se guarda con una decisión», el botón «Guardar decisión» y el mensaje «Guardado.».

«Comprobaciones»: un bloque por criterio, en el orden fijo, con su nombre como subtítulo y un resumen corto a la derecha («2 · 1 en contra»). Cada comprobación es una fila con la insignia del resultado, la base en texto pequeño («Leído»), la afirmación en una o dos frases y debajo la evidencia en monoespaciada («src/index.ts:42»). En Solapamiento, una dice «Se solapa con: ejemplo/graficos-basicos». El criterio sin comprobaciones («Coste») se ve igual, con «Sin comprobar» en gris. Debe poder recorrerse rápido siguiendo la columna de insignias.

«Hallazgos», si los hay: lista con su insignia de evidencia («Preliminar»).

Variante «Planificada»: sin recomendación ni recuentos; cobertura «faltan 8 criterios»; en el panel de decisión, «Podrás decidir cuando la evaluación esté realizada.», sin formulario.
Vista de impresión: sin navegación y sin el formulario de decisión.
```

### 8.2 Proyecto de herramientas

```text
Pantalla: Proyecto «Elegir dependencias para mis proyectos» (insignias «Activo» y «Herramientas»), con objetivo y alcance en texto. No tiene Recetas ni Experimentos: en su lugar, Evaluaciones e Inventario.
- «Evaluaciones»: tabla con Herramienta (enlace a la evaluación), Ámbito («Global» o el repositorio), Estado, Recomendación, Decisión («Sin decidir» en una realizada; «—» en una planificada), Comprobaciones («11 · 7 a favor · 3 en contra») y Cobertura («Completa» o «falta 1 criterio»). Bajo el nombre de la herramienta, en monoespaciada pequeña, la revisión (7 caracteres, o «2.4.0») y la fecha: «34f5195 · 03/12/2026». De la más reciente a la más antigua, con las planificadas al final. Estado vacío: «Aún no hay evaluaciones».
- «Inventario», con la frase «Lo que usas hoy y dónde, en todos tus repositorios y de forma global.»: tabla con Herramienta, Tipo, Ámbito, Uso (Completa o En parte), Versión (completa, en monoespaciada) y Desde (fecha o «—»). Primero Global y después cada repositorio.
- «Hipótesis y conclusiones», igual que en un proyecto de alimentos.
- «Editar proyecto» plegable al final, sin campo de tipo: no se cambia.
```

### 8.3 Proyectos (inicio) y nuevo proyecto

```text
Pantalla: Proyectos (inicio), actualizada. La tabla añade la columna «Tipo» (Alimentos o Herramientas) como insignia neutra. Ejemplos: «Pan de masa madre más esponjoso» (Alimentos, Activo) y «Elegir dependencias para mis proyectos» (Herramientas, Activo).
Panel «Nuevo proyecto»: Título, Tipo (selector Alimentos / Herramientas, con la ayuda «No se puede cambiar después»), Estado, Objetivo y Alcance.
```

### 8.4 Móvil (390 px)

```text
Pantallas móviles, con el patrón de tarjetas de proyecto-movil:
- Proyecto de herramientas: cada evaluación es una tarjeta con la herramienta como título (con la revisión y la fecha debajo) y las insignias de Estado, Recomendación y Decisión juntas en una línea; Ámbito, Comprobaciones y Cobertura como pares etiqueta-valor.
- Evaluación: las cuatro cifras clave en 2 × 2; la revisión completa partida en varias líneas, sin desbordar; cada comprobación como bloque apilado (insignias, afirmación y evidencia partida por caracteres); el formulario de decisión a todo el ancho, con objetivos táctiles de 44 px.
```

### 8.5 Si Stitch se sale del alcance

```text
No añadas formularios para crear herramientas, evaluaciones, comprobaciones ni adopciones: se registran fuera de la app. No inventes puntuaciones globales, porcentajes de confianza ni medidores: solo los recuentos de comprobaciones y la cobertura de criterios.
```

## 9. Ronda 4: lista de productos (05/12/2026)

La lista se veía mal en el móvil (el precio se partía en dos columnas) y no ayudaba a comparar. Se pidió a Stitch una versión para catálogos grandes.

**Recibido**, en [`stitch/`](stitch/): `productos` (sustituye al de la ronda 1; el anterior queda en el historial de git) y `productos-movil`.

**Verificado:** la misma configuración de colores que el `DESIGN.md`. Los scripts solo hacen la demostración (filtrar las filas, cambiar el modo y abrir el menú). Los recursos son los públicos de siempre: Tailwind por CDN, Google Fonts y Material Symbols.

**Aplicado** (decidido por el usuario):
- Buscador por producto, marca o ingrediente, sin distinguir acentos ni mayúsculas.
- Filtro «Último precio», con el recuento en cada opción: «Todos», «Sin precio», «Últimos 7 días», «Últimos 30 días», «Más de 30 días» y «Más de 90 días». Stitch proponía botones con «Sin precio» y «+30 días». El usuario pidió elegir la antigüedad, y un solo selector evita combinar «Sin precio» con una antigüedad, que siempre daría una lista vacía.
- «Ordenar»: «Ingrediente, más barato primero» (por defecto), «Nombre (A–Z)» y «Precio más reciente».
- «Añadir precio» en cada fila: lleva al formulario de la ficha (`#anadir-precio`). En primario si el producto no tiene precio.
- «Sin precio» en advertencia; la fecha y el proveedor, debajo del precio. Una fecha de más de 30 días va en advertencia con «(+30 días)».

**No aplicado o distinto, a propósito:**
- Cifras a la derecha y en monoespaciada: van como en las demás tablas (decidido por el usuario).
- La tarjeta propia del móvil: la tabla usa el patrón compartido de `Table` (etiqueta y valor), como todas.
- «Cargar 20 productos más»: se cargan todos.
- Nombre y marca en dos líneas: el nombre del producto ya lleva la marca (`productLabel`).
- «Menor coste/ud» entre todos los productos: el coste por unidad solo se compara dentro de un ingrediente y de una unidad (g y ml no se comparan), por eso ordena primero por ingrediente y por unidad.
- El orden y la búsqueda se aplican con «Buscar» (un formulario sin JavaScript, como en Proyectos), no al escribir.
- «Guardar producto»: la app dice «Crear producto». El botón «Nuevo producto» va también arriba, como en Proyectos.

## 10. Ronda 5: ficha de producto (06/12/2026)

La ficha no decía arriba cuánto cuesta el producto: había que leerlo en la primera fila de la tabla.

**Recibido**, en [`stitch/`](stitch/): `producto` (sustituye al de la ronda 1; el anterior queda en el historial de git) y `producto-movil` (nuevo). Respecto a la ronda 1, solo cambia la cabecera: «Último precio» y «Coste por g» en un recuadro, y el botón «Añadir precio ahora».

**Verificado:** la misma configuración de colores que la ronda 1, en las dos pantallas. Los únicos scripts son el de cambiar el modo y el del menú del móvil. Los recursos son los públicos de siempre: Tailwind por CDN, Google Fonts y Material Symbols.

**Aplicado** (decidido por el usuario):
- «Último precio» y «Coste por g» (o ml, o ud.) como cifras clave (`StatTile`). Bajo el precio, su fecha y su proveedor; una fecha de más de 30 días va en advertencia con «(+30 días)», como en la lista. Sin precios: «Sin precio» en advertencia y «—».
- «Añadir precio ahora» lleva al formulario (`#anadir-precio`).
- «Añadir precio» en su propia tarjeta, debajo de «Precios».
- Sin «URL donde se vio» al añadir un precio, y sin el enlace del proveedor a esa fuente en la tabla (decidido por el usuario el 2026-12-06). La página de una tienda cambia o desaparece (la de un producto ya daba 404 al comprobarla), así que guardarla no aporta nada después. La app ya no la pide, no la acepta ni la lee. Las URL de los precios importados antes siguen en `sources`.
- **Rangos del historial**, al estilo de camelcamelcamel: «1 mes», «3 meses», «6 meses», «1 año» y «Todo» (por defecto), en una fila encima de la gráfica. No vienen de Stitch: los pidió el usuario. Acotan la gráfica y la tabla a la vez, para que las cifras coincidan. Un mes son 30 días y un año, 365. Un rango sin precios lo dice y da la fecha del último. Van en la URL (`?rango=3-meses`), con enlaces y sin JavaScript. En el móvil caben los cinco en una fila.
- Los rangos son de la ficha, no de la lista. La lista sirve para encontrar productos sin precio o con el precio viejo, y su filtro «Último precio» sigue igual (decidido por el usuario el 2026-12-06).

**No aplicado o distinto, a propósito:**
- «← Productos» en el móvil: la app usa siempre las migas de pan completas (`Breadcrumb`).
- «Disponible» con solo «Sí» y «No (agotado)»: la app añade «No consta», porque lo que no se sabe queda `null`.
- La fecha escrita a mano: la app usa un selector de fecha, con hoy por defecto.
- «Coste por g» fijo: la app usa la unidad del producto.
- `role="alert"` en el aviso de «Editar producto»: es un texto fijo, no un aviso que aparece.
- El icono «add» de Material Symbols: el botón va sin icono, como los demás enlaces con aspecto de botón.
- Las dos cifras en dos columnas en el móvil: van apiladas, porque un precio de RD$1,000 o más no cabe en media pantalla.

### 10.1 Para que Stitch recoja lo que hace la app

Pégalo en el mismo proyecto de Stitch:

```text
Actualiza la pantalla «Producto» (escritorio y móvil) para que coincida con la app. Mantén el sistema visual.
- Encima de la gráfica de «Precios», una fila de botones para elegir el rango: «1 mes», «3 meses», «6 meses», «1 año» y «Todo». El elegido va en primario (relleno) y los demás en secundario (con borde). «Todo» está elegido. El rango acota la gráfica y la tabla. En el móvil caben los cinco en una fila, con el texto más pequeño.
- Estado vacío de un rango: «Ningún precio en este rango. El último es del 21/11/2026.»
- Bajo «Último precio», la fecha y el proveedor en texto pequeño: «21/11/2026 · Supermercados Bravo». Si tiene más de 30 días, la fecha va en advertencia con «(+30 días)».
- En el móvil, las migas de pan como en escritorio (Productos › Harina de trigo todo uso 2 kg), no «← Productos».
- En el móvil, «Último precio» y «Coste por g» apilados, cada uno en su tarjeta: un precio de RD$1,299.00 no cabe en media pantalla.
- «Disponible» tiene tres opciones: «No consta» (por defecto), «Sí» y «No».
- Quita el campo «URL donde se vio» de «Añadir precio».
- La fecha se elige con un selector de fecha.
- El aviso de «Editar producto» es un texto informativo, no una alerta.
```

## 11. Ronda 6: captura de productos (06/12/2026)

El diseño y sus decisiones están en [product-capture.md](../product-capture.md); el prompt, en su sección «Prompt para Stitch». El borrador 1 llegó con huecos de significado fijo y sin estados; este es el borrador 2.

**Recibido**, en [`stitch/`](stitch/):
- `capturar-producto` (escritorio, interactivo: simula elegir fotos), `capturar-producto-movil` (vacía), `capturar-producto-con-fotos` y `capturar-producto-con-fotos-movil`, `capturar-producto-guardando-movil`, `capturar-producto-error-movil` y `capturar-producto-guardada-movil`.
- `capturas` y `capturas-movil`: la lista con el filtro por estado.
- `productos` y `productos-movil`, que sustituyen a los de la ronda 4 (los anteriores quedan en el historial de git). Solo cambian el aviso «3 capturas pendientes · 1 incompleta · Ver capturas» y el botón «Capturar con fotos».

**Verificado:** la misma configuración de colores que las rondas anteriores, en las 11 pantallas. Los scripts solo hacen la demostración (simular las fotos, filtrar), y los recursos son los públicos de siempre (Tailwind por CDN y Google Fonts). Sigue el prompt: tres huecos iguales y cuadrados en fila también en el móvil, «Añadir foto» con `accept="image/*"` sin `capture`, «Quitar foto N» con nombre accesible y 44 px, los pesos, «Preparando…», «Sin reducir · 3,8 MB», «Se subirán 4,2 MB», «Falta una foto», «Guardando…», el error con «Reintentar» y «Guardado como Producto 13». Los ejemplos de la lista no son solo comida (un detergente, una cinta métrica).

**Al aplicarlo, distinto a propósito:**
- La pantalla Productos que dibuja es la de la ronda 4: botones de filtro, «Cargar 20 productos más», «Menor coste/ud», «Guardar producto»… La app ya decidió otra cosa (sección 9). De esta ronda solo se toman el aviso y el botón «Capturar con fotos».
- «Las fotos quedaron en la cola de capturas»: «cola» no es un término del proyecto. La app dirá «Queda pendiente en Capturas».
- Una captura incompleta dice «Falta subir 1 foto», pero la base no sabe cuántas fotos faltan: la subida no terminó y nada más. La app dirá «La subida no terminó».
- Una captura descartada por «Foto borrosa»: una foto que no se lee va a «Por revisar»; «Descartada» es para lo que no va a ser un producto (repetida, equivocada).
- El botón «Capturar» de la pantalla Capturas se llamará «Capturar con fotos», como en Productos.

**Aplicado (06/12/2026):** `/products/capture`, `/products/captures`, y en Productos el aviso y el botón. Además de lo de arriba, distinto a propósito:
- Cada hueco vacío tiene dos botones, «Cámara» y «Galería», en vez de «Añadir foto» (decidido por el usuario el 06/12/2026): desde Android 14, Chrome abre la galería sin ofrecer la cámara, y así la persona elige siempre. El porqué, en la decisión 3 de [product-capture.md](../product-capture.md).
- El filtro por estado es un selector con el recuento en cada opción, como el «Último precio» de Productos, no una fila de botones.
- La lista no muestra miniaturas: el bucket es privado y harían falta URL firmadas. Muestra «1 foto» o «3 fotos».
- Tras un error no hay un «Reintentar» aparte: se vuelve a pulsar «Guardar captura», que reintenta la misma captura (no crea otra).
- «Borrar» aparece en toda captura no procesada, no solo en las incompletas: sirve para quitar una captura equivocada, y la e2e la usa para dejar los datos como estaban. Una procesada no se borra: es el registro de su producto.
- La insignia de una descartada sale en error, como «discarded» en el resto de la app.
- Sin los textos de ejemplo («Ej. …») en los campos.
- Los pesos van en el formato de la app: «268 KB», «1.2 MB».
