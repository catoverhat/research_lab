# Auditorías de UX

Los datos de las auditorías de UX, guardados para decidir más adelante cómo usarlos (ver «Pendiente de decidir»). Ningún agente los lee: `ux-auditor` audita sin tenerlos en cuenta. El plan, las decisiones y la matriz de estados están en [ux-audit.md](../ux-audit.md); la rúbrica, en [ux-rubric.md](../ux-rubric.md).

## Qué hay

- **Un archivo por auditoría:** `<fecha>_<auditor>.md` (`2026-12-07_ux-auditor.md`). No se edita después, salvo para añadir una nota fechada.
- **El registro, [hallazgos.md](hallazgos.md):** todos los hallazgos con su ID y su estado al 07/12/2026.

## El archivo de una auditoría

Una cabecera YAML que se puede comparar entre auditorías, y después el informe completo, tal como lo entregó el auditor (con las rutas relativas a la raíz del repo):

```yaml
---
fecha: 2026-12-07
auditor: ux-auditor
commit: 4faddf4                     # git rev-parse --short HEAD al empezar
rubrica: ux-rubric.md con R1-R8     # qué versión se usó
alcance: tareas 1-7, escritorio, móvil, teclado, red lenta
heuristicas: { H1: 2, H2: 3, H3: 2, H4: 3, H5: 2, H6: 3, H7: 3, H8: 3, H9: 2, H10: 3 }   # n/a si no aplica
nuevos: 21                          # hallazgos que no estaban en el registro
abiertos_por_gravedad: { 4: 1, 3: 3, 2: 17, 1: 11 }      # en el registro, al terminar
---
```

Los ID del informe son los que usó el auditor. El registro dice a qué `UX-NNN` corresponde cada uno.

## El registro

- **ID:** `UX-NNN`, correlativo, uno por problema. Nunca se reutiliza ni se renumera.
- **Gravedad:** la escala de 0 a 4 de NN/g, la de la última comprobación.
- **Estado:**
  - **abierto**;
  - **corregido**, con el commit si se sabe;
  - **descartado**, con el motivo (duplicado de otro, o decisión de la persona usuaria).

  Siempre con la fecha de la última comprobación.

## Privacidad

Es información interna del proyecto. Es privada mientras el repositorio lo sea, y CLAUDE.md ya lo exige: sin eso, GitHub desactiva el workflow que mantiene activo Supabase. Si algún día el repositorio fuera a abrirse, esta carpeta y su historial tendrían que salir antes.

## Pendiente de decidir

El usuario lo pensará más adelante (07/12/2026): cómo usar estos datos y dónde guardarlos. Hoy están aquí, en Markdown dentro del repositorio. Otras opciones:

| Opción | A favor | En contra |
|---|---|---|
| En Research Lab, en Supabase: las auditorías como un tipo de investigación, con sus hallazgos y su nivel de evidencia | Siempre privado (solo la persona dueña puede leerlo) y comparable en la propia app, que es para esto | Un tipo de investigación nuevo, que decide la persona usuaria, y una migración. Podría ir junto al tipo de conocimiento (`CON`), que ya existe |
| GitHub Issues del repositorio privado: uno por hallazgo, con etiquetas | Se sigue cada arreglo (abierto, cerrado, enlazado al commit) | Las notas y la tendencia no encajan, y es un sitio más que mirar |
