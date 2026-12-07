# Nomenclatura de proyectos

**Decidido por el usuario el 2026-12-03.** Sirve para encontrar y ordenar los proyectos cuando crezcan, y para decidir ahora lo que sería caro cambiar después: las claves que ya se citan y las áreas como datos estructurados. Los términos están en el [glosario](glossary.md); las tablas y las reglas de la base, en [database-design.md](database-design.md) (decisiones 25 a 28).

## El sistema

Una clasificación por facetas: **Tipo**, **Estado** y **Área** se combinan como filtros. Además, cada proyecto tiene una **clave** corta para citarlo.

## Clave

Formato `PREFIJO-número`, por ejemplo `ALI-1`.

| Tipo (`module`) | Prefijo | Módulo |
|---|---|---|
| `food` | `ALI` | Alimentos |
| `tools` | `HER` | Herramientas |
| `knowledge` | `CON` | Conocimiento (decidido por el usuario el 2026-12-07) |
| compras | `COM` | Cuando llegue el módulo |

- La asigna la base al crear el proyecto: el prefijo del tipo (función `project_key_prefix`, la única lista de prefijos; un tipo sin prefijo falla) y el siguiente número del dueño en ese tipo.
- No cambia nunca, ni el tipo del proyecto.
- Sin ceros a la izquierda: para ordenar se usa el número, no el texto.
- Se cita en commits, conversaciones y en el contexto para la IA.
- Los proyectos existentes se numeraron por fecha de creación.

## Áreas

Se agrupa por **lo que se estudia**. Es una lista controlada:

| Área | Qué incluye | Ejemplos |
|---|---|---|
| Comida y bebida | Lo que se cocina o prepara para comer o beber | Chocolate a la taza, un jugo, un plato |
| Cuidado del hogar | Limpieza y mantenimiento de la casa | Detergente casero o cuál comprar |
| Equipos | Aparatos y dispositivos | Una freidora de aire, un teléfono |
| Software | Herramientas y dependencias de software | Un plugin de Claude, un paquete npm |

Hoy existen «Comida y bebida» (chocolate) y «Software» (validación de herramientas). Las otras se crean con su primera investigación.

| Caso | Área |
|---|---|
| Chocolate, jugo o plato | Comida y bebida |
| Detergente | Cuidado del hogar |
| Freidora de aire, teléfono | Equipos |
| Plugin de Claude, paquete npm | Software |

### Reglas

- Un área por proyecto, y es opcional («Sin área»).
- El nombre es único por dueño, sin distinguir mayúsculas.
- Renombrar un área cambia todos sus proyectos, sin migración.
- Un área en uso no se borra.
- El área es independiente del tipo: «elegir qué detergente comprar» es de tipo Compras y de área Cuidado del hogar.

### Crear un área nueva

- Solo cuando llega una investigación que no encaja en ninguna.
- Se nombra por lo que se estudia, no por el lugar ni la estancia.
- Sin términos que ya tengan otro significado en el glosario.

## Búsqueda

Sin tildes, por clave, título, objetivo, alcance y área. Los filtros de Tipo, Estado y Área van en la URL. Todo sale de `v_project_list`.

## Lo que se descartó

### Sistemas de notación

| Sistema | Por qué no |
|---|---|
| Johnny.Decimal | Pensado para carpetas, rígido (10 × 10) y con números que hay que memorizar |
| Dewey / CDU | Enormes, para estanterías. Dewey tiene licencia, y sus códigos no se entienden a la vista |
| Códigos de fecha | `created_at` ya ordena |
| Etiquetas libres | Se degradan («chocolate», «Chocolate»). Vendrán como vocabulario controlado cuando un tema cruce áreas |
| SKOS / tesauro formal | Se toma la idea de término preferido, que ya aplica el glosario, no el formato |

PARA se usa en parte: su «Área».

### Nombres de áreas

- «Receta»: ya significa una versión de receta en el glosario y en la pestaña «Recetas».
- «Cocina»: mezcla lo que se cocina con lo que está en la cocina. Una freidora acabaría ahí, y un detergente quedaría en duda.
- Opción A, por lo que se estudia en grueso (Comida y bebida, Limpieza, Desarrollo, Electrodomésticos, Electrónica) y opción B, por ámbito de vida (Cocina, Hogar, Desarrollo, Personal): se eligió la C (la de arriba) por ser la más simétrica y porque «Equipos» agrupa los aparatos de cualquier compra.

## Pendiente, dentro de los módulos

- Herramientas: Package URL (`pkg:npm/…`, `pkg:github/…`) e identificadores SPDX para la licencia.
- Compras: UNSPSC o GS1 GPC para las categorías, con su primer caso.

## Atajos conocidos

- `shortcut:` la búsqueda no tiene índice. Con cientos de proyectos basta; con miles, un índice trigram (`pg_trgm`) sobre `search_text`. Ver [database-design.md](database-design.md#atajos-conocidos).
- `shortcut:` `key_number` es el máximo + 1 del dueño y el tipo. Si se borrara el último proyecto de un tipo, su número se reutilizaría. La app no borra proyectos; si llega a pasar, un contador por tipo.
