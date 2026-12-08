# Visión

Qué es Research Lab, para quién es, qué no es y cómo ha cambiado. Léelo antes que el resto de la documentación: los demás documentos dicen cómo está hecho; este dice para qué.

## Qué es

Una herramienta personal para **investigar y decidir con evidencia**. Cada investigación es un proyecto: se registra lo que se sabe (productos, precios, etiquetas, fuentes), lo que se cree (hipótesis), lo que se prueba (experimentos) y lo que se concluye (hallazgos, con su nivel de evidencia). La pregunta que responde es: **qué conviene hacer o comprar, y por qué**.

El primer caso es el **chocolate a la taza estilo español**, hecho en casa en República Dominicana con productos del supermercado y precios en DOP. Sus objetivos: buena relación precio-calidad, sabor e intensidad, espesor de chocolate español, menos azúcares añadidos, ingredientes fáciles de conseguir y, al final, una receta propia que no dependa de un chocolate comercial.

## Por qué existe

La investigación del chocolate empezó en conversaciones con ChatGPT. Ahí se mezclaban precios verificados con estimaciones, recetas probadas con propuestas e ideas con conclusiones, y nada quedaba ordenado ni se podía comparar. Research Lab guarda esa investigación en una base propia (Supabase), donde:

- cada dato dice de dónde sale, y lo que no se sabe queda vacío;
- lo comprobado no se confunde con lo que se cree ni con lo planificado;
- el coste, la nutrición y las medias sensoriales se calculan, no se escriben a mano;
- una IA puede leer todo el contexto de un proyecto (fase 5) y ayudar a investigar sin inventar.

## Para quién

- **Una persona**, la dueña de la cuenta, que investiga, cocina, puntúa y decide. No hay registro abierto: las cuentas se crean a mano.
- **Quienes prueban** (familia y amigos) aparecen como evaluadores, con su nombre o con un código si la cata es anónima. No tienen cuenta.
- **Los agentes de IA**: los que construyen la plataforma y, desde la fase 5, los que ayudan a investigar. Leen el mismo contexto y siguen las mismas reglas.

## Cómo se ve el éxito

- Elegir la receta, el producto o la compra con datos y poder explicar por qué: "la receta B gusta igual que la A, cuesta menos por taza y lleva menos azúcar añadido".
- Repetir una prueba meses después y compararla con la anterior sin que el historial haya cambiado.
- Empezar otra investigación sin cambiar el esquema ni el código.

## Principios

1. **Evidencia antes que opinión.** Se separa lo comprobado, lo preliminar, lo anecdótico, las hipótesis y lo planificado. Una diferencia solo se llama "mejor" o "peor" si hay datos suficientes para decirlo.
2. **No se inventa.** Ni precios, ni valores nutricionales, ni resultados. Lo desconocido queda `null` y se muestra como "—".
3. **La historia no se reescribe.** Los precios solo se añaden. Una receta probada se congela, y para cambiarla se crea una versión nueva.
4. **Una plataforma, varios tipos de investigación.** Un núcleo común (proyectos, productos, precios, fuentes, hipótesis, hallazgos) y un módulo por tipo (alimentos, herramientas y conocimiento ahora, compras después). Cada módulo nace de su primer caso real, no de suposiciones. Cada tipo sirve a cualquier proyecto del usuario, existente o futuro, no solo a Research Lab: lo que se investiga para uno (como la UX) se plantea para que valga en otro.
5. **Las reglas viven en la base.** Lo que protege los datos es una restricción, un trigger o una función SQL. La app solo lo muestra.
6. **Medir bien antes que medir fino.** Cada escala responde una pregunta y cada punto dice qué significa. Medir depende del módulo; decidir es común (ver [scales.md](scales.md)).
7. **Pequeño y barato.** Cabe en los planes gratuitos de Supabase y Vercel, y no añade nada que la fase actual no necesite.
8. **Se usa también desde el móvil**, en la cocina o en el supermercado, en claro y en oscuro.

## Qué no es

- No es un producto para otros usuarios: no hay equipos, roles ni registro. Si algún día se comparte un proyecto, se añadirán miembros por proyecto (ver [architecture.md](architecture.md#decisiones)).
- No es un recetario ni un blog: una receta importa por los experimentos que la respaldan.
- No es un chat con memoria: la IA lee datos estructurados (sin RAG ni embeddings) y no escribe resultados.
- No tiene backend propio: Supabase (con RLS y vistas) y Next.js bastan.

## Hacia dónde va

El estado de cada fase está en [implementation-plan.md](implementation-plan.md). En resumen:

- **Ya está:** el modelo de datos, la investigación del chocolate importada, la app con su CRUD, los informes de experimento, el comparador, las gráficas, el diseño visual propio y las escalas de las recetas (hedónica de 9 puntos para el agrado y JAR para el ajuste, ver [scales.md](scales.md)). Un ejercicio completo, de la hipótesis a la conclusión, está en [examples.md](examples.md). El módulo de herramientas tiene hecha su base de datos (evaluaciones con comprobaciones, adopciones e inventario) y su primer caso real, y sus pantallas: la lista de evaluaciones, el inventario y el informe de cada evaluación, donde la persona usuaria decide. El agente registra herramientas, comprobaciones y adopciones por scripts. El módulo de conocimiento tiene su base, su primer proyecto (CON-1) y la página de cada pregunta, donde la persona usuaria registra la decisión, la aplicación y el resultado; el agente registra las preguntas, sus afirmaciones y sus opciones por scripts.
- **Después:** la integración con IA (exportar el contexto en JSON y luego el MCP de Supabase en solo lectura), los informes en PDF y la optimización de recetas.
- **Cuando llegue su primer caso:** el módulo de compras (por ejemplo, medir el ruido de varios abanicos antes de comprar uno) y una matriz de decisión con criterios y pesos.

## Evolución

Una fila por cada cambio de rumbo: qué es el proyecto, para quién o qué no es. Lo que se construye en cada fase va en `implementation-plan.md`, no aquí.

| Fecha | Cambio | Por qué | Dónde |
|---|---|---|---|
| 2026-11-26 | Nace como "Food Research Lab": la investigación del chocolate pasa de ChatGPT a una base propia en Supabase | En las conversaciones, los datos verificados y las suposiciones se mezclaban y no se podían comparar | `f0484e2`, `dab76ad` |
| 2026-11-27 | Deja de ser solo de alimentos: un núcleo común y módulos. Se renombra Research Lab | Otras decisiones (qué comprar) necesitan lo mismo: productos, precios, fuentes y pruebas. El plan gratuito admite solo 2 proyectos | `0bc124b`, `f023227` |
| 2026-11-27 | Las reglas que protegen los datos pasan a la base, siguiendo ub-mode | Una regla en un solo sitio; que lo ilegal no se pueda escribir | `f0a4585`, `b8719f5` |
| 2026-11-27 | La fase 4 pasa de "dashboard" a experimentación: un informe profesional por experimento, con una referencia elegida y un comparador | Cada prueba necesita sus conclusiones y compararse con su control | `c81a3e3` |
| 2026-11-27 | Cada atributo sensorial dice qué mide: agrado o intensidad | Quien puntuaba no sabía si más dulzor era más dulce o mejor | `bb73593` |
| 2026-12-01 | Diseño visual propio (Stitch), con modo oscuro y tablas en tarjetas en el móvil | Usarlo a diario, también desde el teléfono | `8bd85b8`, `8068a72` |
| 2026-12-02 | Las escalas se piensan por pregunta: medir depende del módulo y decidir es común. Recetas: hedónica de 9 puntos y JAR. Compras: matriz de decisión. Se consideró 0-5 para todo y se descartó. Las notas antiguas de agrado se convirtieron por regla de tres y las de intensidad se borraron, para volver a puntuarlas | Con 0-10 no se sabía qué significaba cada nota ni qué cambiar en la receta, y un teléfono no se valora como una receta | [scales.md](scales.md) |
| 2026-12-02 | Validar herramientas y dependencias (repos, paquetes, librerías, apps, servicios, skills, plugins, servidores MCP, agentes, acciones de GitHub) frente a lo que ya se usa pasa a ser un tipo de investigación: el módulo de herramientas | Estas validaciones se repiten y se perdían en las conversaciones. Son decisiones con evidencia como las demás: con comprobaciones trazables, una recomendación y la decisión de la persona usuaria | migración `tools_module` y este documento |
| 2026-12-02 | Se escribe esta visión | Dejar registro de para qué es el proyecto y cómo cambia, para personas y agentes de IA | este documento |
| 2026-12-07 | Las investigaciones que llevan a una decisión sin código ni datos medidos (teoría, pruebas y experiencia; las primeras, de UX) pasan a ser un tipo de proyecto: Conocimiento | El usuario quiere poder comprobar las conclusiones sacadas de esa información y el resultado de aplicarlas. Hasta ahora vivían en Markdown sueltos (`research/knowledge/`) | `database-design.md`, decisiones 30 a 34 |
| 2026-12-07 | Todos los tipos de investigación sirven a cualquier proyecto del usuario, existente o futuro, no solo a Research Lab | El usuario: lo de UX, por ejemplo, no puede ser solo de este proyecto, sino algo que tenga sentido aquí y se pueda reutilizar en otro | Principio 4; `glossary.md` y `database-design.md` (decisión 30) |
