# Ejemplos

Ejercicios completos, de la pregunta a la conclusión, uno por cada tipo de investigación. Enseñan cómo se usa la plataforma y cómo se ve cada paso.

> **Todo lo de este documento es inventado:** productos, precios, notas y personas. Sirve para entender el proceso. No son datos del proyecto, no se importan y no se citan como evidencia.

Hay dos ejemplos:

1. **Recetas (módulo de alimentos, en uso):** un almuerzo, de la hipótesis al informe. Usa la escala hedónica y la JAR ([scales.md](scales.md)).
2. **Compras (futuro):** elegir un teléfono con una matriz de decisión. Ese módulo todavía no existe; aquí se ve cómo funcionaría.

Los términos son los del [glosario](glossary.md). Las cifras usan el formato de la app (es-DO): punto decimal y precios en RD$.

---

## 1. Recetas: el arroz con pollo de los martes

### La pregunta

El arroz con pollo de casa sale salado. ¿Se puede bajar la sal sin que guste menos?

### 1.1 Proyecto

| Campo | Valor |
|---|---|
| Título | Arroz con pollo de los martes |
| Objetivo | Bajar la sal sin perder agrado, a un coste igual o menor |
| Alcance | Receta para 4 raciones de 350 g; evalúan 3 personas de la casa |
| Estado | Activo |

### 1.2 Productos y precios

Cada producto es una presentación concreta: su tamaño y su unidad no cambian. Cada precio es una observación con fecha y fuente, y solo se añade.

| Producto | Envase | Precio (RD$) | Visto el | Fuente |
|---|---|---|---|---|
| Arroz grano largo | 907 g | 95.00 | 2026-12-07 | Página del supermercado |
| Pollo en piezas | 1,000 g | 210.00 | 2026-12-07 | Foto de la etiqueta de precio |
| Sal fina | 500 g | 25.00 | 2026-12-07 | Página del supermercado |
| Sazón completo | 200 g | 60.00 | 2026-12-07 | Página del supermercado |
| Aceite vegetal | 1,000 ml | 260.00 | 2026-12-07 | Página del supermercado |

Cada producto lleva además su ficha nutricional, tomada de la etiqueta. Si un producto no tiene ficha, la nutrición de la receta sale parcial y lo dice ("—" en los nutrientes que faltan).

### 1.3 Hipótesis

> Bajar la sal de 10 g a 7 g deja la sal en «justo» para la mayoría, sin bajar el agrado global.

Estado: **pendiente**. Al planificar el experimento que la pone a prueba, la persona la cambia a **en prueba**: la app no cambia los estados sola.

### 1.4 Recetas

La receta de siempre es el control: **A01 v1**. Para cambiarla no se edita: se crea una **versión nueva**, A01 v2, con `parent_id` apuntando a v1.

| Producto | A01 v1 (control) | A01 v2 |
|---|---|---|
| Arroz grano largo 907 g | 400 g | 400 g |
| Pollo en piezas 1,000 g | 800 g | 800 g |
| Sal fina 500 g | 10 g | **7 g** |
| Sazón completo 200 g | 8 g | 8 g |
| Aceite vegetal 1,000 ml | 30 ml | 30 ml |
| **Raciones** | 4 de 350 g | 4 de 350 g |

Solo cambia la sal: es la única variable del experimento.

### 1.5 Experimentos

| Experimento | Receta | Fecha | Estado | Comparar con |
|---|---|---|---|---|
| E1 | A01 v1 | 2026-12-08 | Realizado | — |
| E2 | A01 v2 | 2026-12-15 | Realizado | E1 |

- **Condiciones** (en cada uno): "Olla de siempre, fuego medio, 20 min tapado. Se sirve a los 10 min."
- E2 empezó **planificado**. Al marcarlo realizado, con su fecha:
  - la composición de A01 v2 queda **congelada**: otro cambio será A01 v3;
  - E2 ya no puede volver a planificado; si se registró por error, se borra.

### 1.6 Evaluación sensorial

Evalúan Ana, Luis y una tercera persona en cata anónima, con el código **P3**. Quien evalúa elige **frases**; la app guarda el número. Para Ana en E2, el formulario se ve así:

```text
Agrado: cuánto te gusta
  Global       ( ) Sin evaluar
               ( ) Me gusta muchísimo
               (•) Me gusta mucho                  -> 8
               ( ) Me gusta moderadamente
               ...
Ajuste: cómo está, frente a como te gusta
  Sal          ( ) Sin evaluar  ( ) Le falta mucho  ( ) Le falta un poco
               (•) Justo como me gusta              -> 0
               ( ) Se pasa un poco  ( ) Se pasa mucho
  Otro atributo 1: «cocción»   (•) Justo como me gusta  -> 0
```

"Sal", "cocción" y "jugosidad" los añade este proyecto. Son atributos de **ajuste**, como todos los que añade un proyecto. Una vez usados, el formulario los ofrece en los experimentos siguientes.

Las notas que quedan guardadas:

| Experimento | Evaluador | Global | Apariencia | Sal | Cocción | Jugosidad | Comentario |
|---|---|---|---|---|---|---|---|
| E1 | Ana | 7 | 7 | +1 | 0 | 0 | — |
| E1 | Luis | 6 | 7 | +2 | 0 | −1 | Muy salado. |
| E1 | P3 | 7 | 8 | +1 | −1 | 0 | — |
| E2 | Ana | 8 | 7 | 0 | 0 | 0 | — |
| E2 | Luis | 7 | 8 | 0 | 0 | 0 | — |
| E2 | P3 | 7 | 8 | −1 | 0 | −1 | Un pelín soso para mí. |

Global y Apariencia van de 1 a 9 (agrado). Sal, Cocción y Jugosidad van de −2 a +2 (ajuste; 0 = justo). En la base, cada nota es una fila que dice su escala:

```json
{ "evaluator": "Ana", "attribute": "overall", "scale": "hedonic", "score": 8 }
{ "evaluator": "Ana", "attribute": "sal",     "scale": "jar",     "score": 0 }
```

### 1.7 El informe de E2

Así se ve la página de E2. Todo lo que no es texto escrito por la persona sale de las vistas, calculado.

**Cifras clave**

| Nota global | Coste por ración | Evaluadores | Referencia |
|---|---|---|---|
| **7.3 / 9** · 3 evaluaciones · desv. 0.58 · ▲ +0.7 vs referencia | **RD$55.11** · precios del 15/12/2026 · ▼ RD$0.04 vs referencia | **3** · 15 notas registradas | **A01 v1** · 08/12/2026 |

La subida de la nota global sale en verde, como mejor, porque hay al menos 2 evaluaciones por lado. Con una sola evaluación en un lado, la diferencia se muestra neutra.

**1. Objetivo e hipótesis.** El texto de la hipótesis.

**2. Diseño.** "Comparado con A01 v1 · 08/12/2026 · Realizado", y lo que cambia:

| Producto | Referencia | Este | Cambio |
|---|---|---|---|
| Sal fina 500 g | 10 g | 7 g | Cambia (−3 g) |
| Arroz, pollo, sazón y aceite | igual | igual | Igual |

**3. Materiales y método.** La composición congelada, la preparación y las condiciones.

**4. Resultados.**

*Agrado* (escala hedónica: 1 = me disgusta muchísimo, 5 = ni me gusta ni me disgusta, 9 = me gusta muchísimo):

| Atributo | Evaluaciones | Media | Rango | Desv. típica | Referencia | Diferencia |
|---|---|---|---|---|---|---|
| Global | 3 | 7.3 | 7 a 8 | 0.58 | 6.7 | +0.7 |
| Apariencia | 3 | 7.7 | 7 a 8 | 0.58 | 7.3 | +0.3 |

*Ajuste* (escala JAR: −2 = le falta mucho, 0 = justo como me gusta, +2 = se pasa mucho):

| Atributo | Evaluaciones | Le falta | Justo | Se pasa | Media | Rango | Referencia |
|---|---|---|---|---|---|---|---|
| Cocción | 3 | 0 | 3 | 0 | 0 | 0 a 0 | −0.3 |
| Jugosidad | 3 | 1 | 2 | 0 | −0.3 | −1 a 0 | −0.3 |
| Sal | 3 | 1 | 2 | 0 | −0.3 | −1 a 0 | +1.3 |

Cada escala tiene su gráfica de puntos: la media, el rango y una línea desde la referencia. La de ajuste se centra en «justo». En la sal, la línea va de +1.3 (se pasaba) a −0.3 (casi justo). El ajuste no lleva columna de diferencia: lo mejor es 0, así que una resta con signo no diría si mejoró.

*Coste a precios de su fecha:*

| | Este experimento | Referencia | Diferencia |
|---|---|---|---|
| Lote | RD$220.45 | RD$220.60 | −RD$0.15 (0%) |
| Por ración | RD$55.11 | RD$55.15 | −RD$0.04 (0%) |

*Nutrición por ración* (extracto):

| | Este experimento | Referencia | Diferencia |
|---|---|---|---|
| Sodio | 1,147.5 mg | 1,440 mg | −292.5 mg (−20%) |

**5. Observaciones.** "P3 lo nota algo soso; los otros dos, justo."

**6. Conclusiones** (ver 1.8).

**7. Limitaciones**, que la app deriva de los datos: "Evaluado por 3 personas."

### 1.8 Conclusión y veredicto

Se añade una conclusión desde el informe, con su nivel de evidencia:

> **Preliminar.** Con 7 g de sal, 2 de 3 personas la encuentran justa (con 10 g, ninguna: las 3 decían que se pasaba). El agrado global sube de 6.7 a 7.3, y el sodio por ración baja un 20 %.

- **Por qué es preliminar y no confirmada:** son 3 personas y una sola sesión por receta, en días distintos. Una prueba de consumidores pediría al menos 60 personas. Aquí el resultado describe el gusto de esta casa, que es lo que se busca, pero se confirma repitiendo la prueba.
- **Veredicto de la hipótesis:** se queda **en prueba**.
- **Siguiente paso:** una réplica de A01 v2 (E3, comparar con E2). Si se sostiene, la conclusión pasa a **confirmada** y la hipótesis a **respaldada**. Si P3 sigue notándolo soso, se puede probar 8 g en A01 v3.

### 1.9 En el comparador

Al elegir E1 y E2 en el comparador se ven, lado a lado:
- las cifras clave;
- una gráfica y una tabla por escala. Las barras de agrado salen de 5 y las de ajuste salen de «justo». En las celdas de ajuste aparecen los conteos, por ejemplo "−0.3 (n=3) · le falta 1 · justo 2 · se pasa 0";
- la composición, con la sal marcada «Cambia»;
- la nutrición.

### 1.10 Lo que enseña el ejemplo

- **Una variable por experimento:** solo cambia la sal, y la referencia es el control.
- **Las recetas no se editan:** la versión nueva conserva la historia, y la receta probada queda congelada.
- **Agrado y ajuste responden preguntas distintas:** el agrado dice si gusta más; el ajuste dice qué corregir.
- **Nada se rellena a mano:** coste, nutrición, medias y conteos salen de las vistas. Lo que no se sabe queda "—".
- **La evidencia tiene nivel:** pocas personas y una sola sesión dan un resultado preliminar, no uno confirmado.

---

## 2. Compras: elegir un teléfono (futuro)

> El módulo de compras todavía no existe. Este ejemplo muestra cómo funcionaría la matriz de decisión que proponen [architecture.md](architecture.md#módulos) y [scales.md](scales.md#compras-dirección-se-diseña-con-el-primer-caso). Se diseñará con el primer caso real.

### La pregunta

¿Qué teléfono comprar con un presupuesto de RD$25,000?

### 2.1 Opciones y requisitos

Los requisitos son de sí o no: deciden quién juega.

| Requisito | A | B | C | D |
|---|---|---|---|---|
| Precio ≤ RD$25,000 | Sí | Sí | Sí | Sí |
| NFC | Sí | Sí | Sí | **No** |
| 128 GB o más | Sí | Sí | Sí | Sí |

**D queda descartado** por no tener NFC.

### 2.2 Criterios deseables

Los deseables, con su peso, deciden quién gana. Cada uno tiene su dirección y su fuente.

| Criterio | Peso (1-5) | Dirección | Cómo se mide | A | B | C |
|---|---|---|---|---|---|---|
| Batería | 5 | Más es mejor | Horas de vídeo en bucle al 50 % de brillo (medición propia: un experimento sobre el producto) | 9.5 h | 11.0 h | 8.0 h |
| Cámara de noche | 4 | Más es mejor | Fotos de la misma escena, juzgadas lado a lado (1 malo, 2 flojo, 3 correcto, 4 bueno, 5 excelente) | 4 | 3 | 5 |
| Precio | 3 | Menos es mejor | Precio observado, con fuente | RD$22,500 | RD$19,900 | RD$24,800 |
| Actualizaciones | 3 | Más es mejor | Años prometidos en la web del fabricante | 4 | **—** | 5 |
| Peso | 2 | Menos es mejor | Gramos, ficha técnica | 190 g | 205 g | 175 g |

No se encontró cuántos años de actualizaciones tiene B. Ese dato queda **"—"**, nunca 0.

### 2.3 Puntuación

Cada criterio se normaliza entre las opciones: la mejor saca 1, la peor saca 0 y las demás quedan en proporción, según la dirección. Después se multiplica por el peso. El total se expresa sobre 100 (suma de pesos = 17).

| Criterio (peso) | A | B | C |
|---|---|---|---|
| Batería (5) | 0.50 | 1.00 | 0.00 |
| Cámara de noche (4) | 0.50 | 0.00 | 1.00 |
| Precio (3) | 0.47 | 1.00 | 0.00 |
| Actualizaciones (3) | 0.00 | — | 1.00 |
| Peso (2) | 0.50 | 0.00 | 1.00 |
| **Total (sobre 100)** | **40.6** | **47.1 a 64.7** (parcial: falta 1 dato) | **52.9** |

El total de B es un rango porque le falta un dato: 47.1 si sus actualizaciones fueran las peores y 64.7 si fueran las mejores. Un total parcial nunca se presenta como completo.

### 2.4 Sensibilidad

¿Cambia el ganador si un peso se mueve un poco? Con la batería a 6 en vez de 5, C saca 50.0 y B entre 50.0 y 66.7: empatan en el peor caso de B. La decisión depende de cuánto importa la batería y del dato que falta.

### 2.5 Conclusión

> **Preliminar.** Con los datos actuales gana C (52.9), pero B puede superarlo: va de 47.1 a 64.7 según sus años de actualizaciones. Antes de comprar hay que averiguar ese dato.

**Siguiente paso:** buscar las actualizaciones de B en la web del fabricante, registrarlas con su fuente y volver a mirar la matriz.

### 2.6 Lo que enseña el ejemplo

- **Los requisitos van antes que los pesos:** D no compite, por bueno que sea en lo demás.
- **Cada valor se mide en su unidad y con su fuente:** la escala de 5 puntos con palabras se usa solo para lo subjetivo.
- **La normalización es relativa a las opciones:** si se añade un teléfono E, las puntuaciones de A, B y C cambian.
- **Un dato que falta se ve:** el total de B es un rango, no un número inventado.
- **Un 52.9 frente a un 47.1 no es una verdad:** la prueba de sensibilidad dice si el ganador aguanta cambios pequeños en los pesos.
- **La misma matriz sirve para las recetas:** el arroz con pollo podría decidirse con criterios como agrado global, coste por ración y sodio por ración.
