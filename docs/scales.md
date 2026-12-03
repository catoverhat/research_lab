# Escalas de valoración

**Decidido por el usuario el 2026-12-02:** la escala hedónica de 9 puntos y la JAR sustituyen a la de 0 a 10 en las recetas. Están aplicadas en la migración `20261202233925_sensory_scales`. Las frases de cada punto viven en `src/modules/food/experiments/sensory.ts`, y los términos, en el [glosario](glossary.md).

No hay una escala que sirva para todo. Cada escala responde **una pregunta**, y cada tipo de investigación hace preguntas distintas. Por eso la plataforma separa dos capas:

- **Medir**, que depende del módulo: cómo se valora una receta no es cómo se valora un teléfono.
- **Decidir**, que es común a todos: una matriz de decisión que combina las medidas (agrado, coste, nutrición, especificaciones) con pesos. Ya estaba prevista en [architecture.md](architecture.md#módulos).

| Pregunta | Escala | Módulo | Estado |
|---|---|---|---|
| ¿Cuánto gusta? | Hedónica de 9 puntos | Alimentos | En uso |
| ¿Qué le cambio? | JAR, "justo como me gusta" (5 puntos) | Alimentos | En uso |
| ¿Mejoró frente a la referencia? | Preferencia pareada: "¿cuál prefieres?" | Alimentos | Siguiente paso |
| ¿Qué opción conviene? | Matriz de decisión ponderada | Común (compras primero) | Se diseña con su primer caso |

## Recetas (módulo de alimentos)

Sirve para cualquier plato: el chocolate hoy, un almuerzo mañana. Los atributos los pone cada proyecto; las escalas son siempre las mismas.

### Agrado: escala hedónica de 9 puntos

La pregunta es "¿cuánto te gusta?". Se usa para la nota Global y, si se quiere, para cada aspecto (apariencia, aroma, sabor, textura).

| Punto | Palabra |
|---|---|
| 9 | Me gusta muchísimo |
| 8 | Me gusta mucho |
| 7 | Me gusta moderadamente |
| 6 | Me gusta ligeramente |
| 5 | Ni me gusta ni me disgusta |
| 4 | Me disgusta ligeramente |
| 3 | Me disgusta moderadamente |
| 2 | Me disgusta mucho |
| 1 | Me disgusta muchísimo |

- **Por qué esta:** es el estándar para medir agrado en alimentos desde 1957, así que los resultados se pueden leer igual que en la literatura. Cada punto tiene su palabra, tiene un punto neutro y separa mejor que la de 5 puntos productos parecidos.
- **Cómo se pregunta:** quien evalúa ve las palabras en una lista vertical, como en la papeleta original, y no los números. La versión con palabras y la versión solo con números no son equivalentes, y con números aparece el redondeo. Se guarda el número del 1 al 9.
- **Cómo se lee:** la media con su palabra ("7,3: entre moderadamente y mucho") y el número de evaluaciones.

### Ajuste: escala JAR ("justo como me gusta")

La pregunta es "¿cómo está el dulzor?". Se usa para cada atributo que se puede corregir en la receta.

| Valor | Palabra | Dulzor | Cocción |
|---|---|---|---|
| −2 | Le falta mucho | Muy poco dulce | Crudo |
| −1 | Le falta un poco | Algo poco dulce | Un poco crudo |
| 0 | Justo como me gusta | Justo | Justo |
| +1 | Se pasa un poco | Algo dulce de más | Un poco pasado |
| +2 | Se pasa mucho | Demasiado dulce | Pasado |

- **Por qué esta:** dice qué cambiar en la versión siguiente ("se pasa de dulce: menos azúcar"), que es para lo que se prueba una receta. Resuelve el problema de la escala de intensidad, donde "dulzor 7" no decía si eso era bueno.
- **Atributos:** el formulario ofrece sabor, aroma, dulzor, amargor y espesor, más los que cada proyecto añade, que siempre son de ajuste. Por ejemplo:
  - chocolate: dulzor, amargor, sabor, espesor;
  - un almuerzo: sal, picante, cocción, jugosidad, porción.
- **Cómo se lee:**
  - cuántas respuestas fueron "justo" y hacia qué lado se desvían las demás;
  - la media de −2 a +2, donde 0 es lo ideal;
  - entre versiones, si un atributo se acerca a 0, la receta converge.
- **Con más evaluadores:** se puede añadir el análisis de penalización (cuánto baja el agrado Global cuando un atributo no está justo). Solo se calcula cuando cada grupo reúne al menos un 20 % de las respuestas. Con 1 a 4 personas, esos grupos son demasiado pequeños: se muestran solo los conteos y la dirección.
- **Límite conocido:** la escala mezcla intensidad y agrado, y el punto ideal cambia de una persona a otra. Aquí eso juega a favor: el ideal que se busca es el de quien va a comer la receta.

### Siguiente paso: preferencia pareada

"¿Cuál prefieres: esta o la referencia?", con las dos probadas en la misma sesión. Comparar dos medias puntuadas en días distintos mezcla la receta con el día, y con pocos evaluadores eso pesa. Encaja con "Comparar con" y se añade cuando haga falta separar dos recetas muy parecidas.

### Lo que no resuelve ninguna escala

Una prueba de consumidores pide al menos 60 personas. Aquí evalúan de 1 a 4 personas, así que los resultados describen el gusto de esa casa, no el de la población. Eso es lo que busca el proyecto, pero los hallazgos que salen de pocas evaluaciones se registran como preliminares, y se confirman repitiendo la prueba.

## Compras (dirección, se diseña con el primer caso)

Elegir un teléfono no es una cata. La mayoría de los criterios se miden en su unidad, y lo que hay que hacer es combinarlos. La forma habitual para una compra tiene tres partes:

1. **Requisitos (sí o no):** descartan opciones. Por ejemplo: "cuesta menos de X DOP", "tiene NFC". Es la parte "debe" del método Kepner-Tregoe: los requisitos deciden quién juega; los deseables, quién gana.
2. **Deseables con peso:** cada criterio con su peso relativo y su dirección ("menos peso es mejor"):
   - **Medidos:** en su unidad y con su fuente (precio, batería en horas medidas, peso en gramos, almacenamiento). Se normalizan entre las opciones según la dirección.
   - **Subjetivos** (cómo se siente en la mano, fotos de noche): una escala de 5 puntos con palabra en cada punto (malo, flojo, correcto, bueno, excelente). Mejor aún, comparando las opciones lado a lado.
3. **Resultado:** la suma ponderada de los deseables, con lo que aporta cada criterio, y una prueba de sensibilidad: ¿cambia el ganador si un peso sube o baja un poco? Un total de 3,8 frente a 3,6 puede esconder un peso puesto a ojo.

Un dato que falta queda `null` y el total se marca como parcial ("faltan 2 datos"), igual que el coste de una receta. La misma matriz sirve para el chocolate, con criterios como agrado Global, coste por ración, azúcar por ración y disponibilidad: es el "índice de calidad" que proponía la investigación original.

## Lo que se descartó

- **0-10 (escala numérica de 11 puntos, la de hoy).** Viene de la clínica, para medir el dolor, y solo pone palabras en los extremos. Con medios puntos admite 21 valores que nadie distingue. La gente redondea a números redondos, y no es un estándar para medir agrado en alimentos.
- **0-5 para todo (propuesta el 2026-12-02 y descartada el mismo día).** Pone palabra en cada punto, pero el agrado de 0 a 5 no tiene punto neutro y no es un estándar. Además, medir intensidad no dice qué cambiar. La hedónica de 9 puntos también pone palabra en cada punto, así que ese argumento no favorecía a 0-5.
- **Escalas de intensidad (0-5 por categorías, Spectrum de 0 a 15).** Son para paneles entrenados, con referencias físicas que probar antes, y no dicen si un valor es bueno. Si algún día hace falta describir un producto sin juzgarlo, vuelven como opción.
- **Hedónica de 5 puntos.** Es más fácil, pero separa peor. Con pocos evaluadores, cada punto de discriminación cuenta.
- **LAM, gLMS y CATA.** Las dos primeras son herramientas de investigación, más complejas, que aquí aportan poco. CATA (marcar los descriptores que se notan) puede complementar algún día el campo de comentarios.

## Qué dice la evidencia

1. **Pasar de unos 7 puntos aporta poco.** La fiabilidad y la validez mejoran hasta 4-7 categorías y casi nada después (Lozano y colegas, 2008). La hedónica tiene 9 puntos, pero todos con palabra; esa es la diferencia con 0-10.
2. **Una palabra en cada punto da datos más fiables** que palabras solo en los extremos: 0,72 frente a 0,51 en escalas de 7 puntos (Krosnick y Fabrigar, 1997; Alwin, 2007, citados en una fuente secundaria).
3. **La gente redondea** en las escalas numéricas finas: el 89 % de las respuestas de una escala visual terminaban en 0 (Shmueli, 2005).
4. **Los números cambian el sentido de las palabras** (Schwarz y colegas, 1991). Por eso la hedónica se presenta con palabras y no con números.
5. **La hedónica de 9 puntos separa mejor que la de 5** en adultos, aunque la evidencia es mixta y depende de lo atento que esté quien evalúa (Addo-Preko y colegas, 2023).
6. **Con JAR, un atributo está "optimizado"** cuando al menos un 70-75 % de las respuestas son "justo". La penalización solo se calcula en grupos de al menos un 20 % de las respuestas.

## Qué cambió (2026-12-02)

- **Datos existentes (decisión del usuario):**
  - Las notas de agrado (Global y Apariencia) se convirtieron con una regla de tres, `redondeo(1 + nota × 0,8)`: 8 → 7 y 9 → 8. Es una aproximación, y el usuario las volverá a puntuar.
  - Las notas de intensidad se borraron, porque no tienen equivalente en JAR: "dulzor 7" no dice si se pasa. Así no queda ninguna nota que nadie dio.
  - En hosted eran 15 notas de 2 experimentos y 2 evaluadores: 4 de agrado convertidas y 11 de intensidad borradas. La migración se detiene si algún evaluador fuera a quedarse sin ninguna nota.
- **Base:**
  - cada nota guarda su escala (`hedonic` o `jar`) en puntos enteros;
  - los `check` validan el rango de cada escala y que cada atributo tenga una sola escala: Global y Apariencia son de agrado, y todos los demás, de ajuste;
  - las vistas agrupan por escala, y en el ajuste cuentan cuántas respuestas le falta, justo y se pasa.
- **App:**
  - el formulario pide frases: una lista vertical para el agrado y una fila para el ajuste, con «Sin evaluar» marcado al empezar;
  - el informe y el comparador muestran cada escala por separado, con su gráfica y su tabla;
  - en el ajuste no se muestra la diferencia con la referencia, porque lo mejor es 0 y una resta con signo no dice si mejoró. Se ven las dos medias y los conteos.

**Pendiente:** la preferencia pareada, el análisis de penalización (cuando haya más evaluadores) y la matriz de decisión.

## Fuentes

Leídas en resumen o en fuentes secundarias. Las normas ISO 4121, ISO 11136 y ASTM MNL63 son de pago y no se leyeron.

- Escala hedónica de 9 puntos (Peryam y Pilgrim, 1957): [Sensory Society](https://sensorysociety.org/knowledge/sspwiki/Pages/The%209-point%20Hedonic%20Scale.aspx); con palabras en español: [EDIS, Universidad de Florida](https://journals.flvc.org/edis/article/download/120535/118953/179710)
- La hedónica con palabras frente a la numérica, y la ordenación como alternativa (Wichchukit y O'Mahony, 2015): [ResearchGate](https://www.researchgate.net/publication/267931479_The_9-point_hedonic_scale_and_hedonic_ranking_in_Food_Science_some_reappraisals_and_alternatives)
- JAR en español, la hedónica de 9 puntos para la aceptación global: [Fernández, García y Fuentes, UPV](https://riunet.upv.es/bitstream/handle/10251/104054/Fernndez%3BGarca%3BFuentes-AplicacindelasescalasdepuntoidealoJust-About-Right%28JAR%29ena....pdf?sequence=1)
- JAR: [ASTM MNL63 (2009)](https://store.astm.org/mnl63-eb.html), [Wikipedia](https://en.wikipedia.org/wiki/Just-About-Right_scale); análisis de penalización: [Sensory Society](https://sensorysociety.org/knowledge/sspwiki/Pages/Penalty%20Analysis.aspx)
- Pruebas hedónicas con consumidores: [ISO 11136:2014](https://www.iso.org/standard/50125.html); tamaño mínimo de 60 personas: [UFPR](https://docs.ufpr.br/~aanjos/SENSOMETRIA/slides/Sensorial%20Consumidor.pdf)
- Número de categorías (Lozano, García-Cueto y Muñiz, 2008): [Methodology 4(2)](https://doi.org/10.1027/1614-2241.4.2.73)
- Palabras en todos los puntos (Krosnick y Fabrigar; Alwin; Fowler): [National Academies](https://www.nap.edu/read/11474/chapter/15)
- Redondeo (Shmueli, 2005): [PMC1308843](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC1308843/)
- Los números cambian el sentido de las palabras (Schwarz y colegas, 1991): [Public Opinion Quarterly 55](https://www.mcgill.ca/healthpsychologylab/files/healthpsychologylab/rating_scales_numeric_values_may_change_the_meaning_of_scale_labels.pdf)
- 3, 5, 7 y 9 puntos con 164 consumidores (Addo-Preko y colegas, 2023): [Frontiers](https://doi.org/10.3389/frfst.2023.1071216)
- Flavor Profile y Spectrum: [Sensory Society, Flavor Profile](https://sensorysociety.org/knowledge/sspwiki/Pages/Flavor%20Profile.aspx), [Sensory Society, Spectrum](https://sensorysociety.org/knowledge/sspwiki/Pages/Spectrum%20Descriptive%20analysis.aspx)
- Escala numérica de 11 puntos: [Physiotherapy Canada](https://physiotherapy.ca/numeric-rating-scale-nrs-11)
- Matrices de decisión (Kepner-Tregoe, Pugh, suma ponderada): [NASA, Survey of trade study methods](https://www.nasa.gov/wp-content/uploads/2016/10/survey_of_trade_study_methods_-_baker.pdf), [Pugh matrix](https://wikipedia.com/wiki/Pugh_matrix)
