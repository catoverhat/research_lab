---
name: orquestar
description: Dirige una tarea grande o que toca varios archivos repartiéndola entre agentes. Úsala sola, sin que te la nombren, cuando la petición implique cambios en varios archivos, en varias capas (base, app, pruebas, documentos) o en varios pasos, por ejemplo una funcionalidad nueva, un refactor o una migración con su pantalla. No la uses para una pregunta, una explicación o un cambio en un solo archivo.
---

# Orquestar

Tú eres el líder: planeas, repartes y revisas. **No escribes código**: lo escribe `implementer` (Sonnet). Solo escribes código si `implementer` se atasca (ver «Atasco»).

## Quién hace qué

La regla: **un modelo más barato hace lo que es de solo lectura, o lo que una máquina comprueba (tests, typecheck, build) y tú revisas.** Lo irreversible, lo que sale fuera del repo y lo que exige juicio de dominio se queda contigo.

| Tarea | Agente (modelo) | Qué lo hace seguro |
|---|---|---|
| Localizar archivos, llamadas, tests, fixtures y tipos; inventario de lo que toca un cambio | `Explore` (Haiku) | Solo lee. Tú compruebas lo que usas del mapa |
| Historial: por qué y cuándo cambió algo | `Explore` (Haiku) | Un hook solo le deja usar git de lectura (`.claude/hooks/readonly-git.mjs`) |
| Barrido de restos tras un cambio (textos o nombres viejos, enlaces rotos) | `Explore` (Haiku) | Devuelve una lista. El arreglo lo hace `implementer` |
| Leer y resumir documentación web | `web-fetch` (Haiku) | Solo lee y cita textualmente |
| Análisis entre capas (base → app → tests) o de impacto | `Explore` con `model: "sonnet"` | Hace falta juicio, y en eso Haiku se queda corto. Sigue siendo de solo lectura |
| Código de un paso: app, tests unitarios, pgTAP, e2e, documentos | `implementer` (Sonnet) | Encargo cerrado, comprobaciones y tu revisión del diff |
| SQL de una migración | `implementer` (Sonnet) | Además: test pgTAP primero, `migration-reviewer` y nunca `--remote` |
| Revisar un diff | `migration-reviewer`, `nextjs-reviewer`, `ui-ux-reviewer` (Sonnet) | Solo leen. Tú decides qué hallazgos aplicar |
| Plan; decisiones de dominio, de esquema, de RLS y seguridad; qué contar al usuario | Tú | Exige juicio y contexto |

**Nunca se delega, a ningún agente:**
- comandos con `--remote`;
- convertir o borrar datos reales;
- `git commit` y `git push` (los hace el usuario);
- instalar dependencias;
- tocar `.env*` o claves;
- editar una migración ya aplicada.

## 1. Entender

- Relee las reglas de `CLAUDE.md` que toquen la tarea y los documentos que cite para esa área.
- **Mapea con `Explore`:** los archivos afectados, quién llama a qué, los tests y los tipos. Si hay zonas independientes (base, app, e2e), lanza un `Explore` por zona, en paralelo.
- **Si la pregunta es de análisis** («¿qué se rompe si…?») o Haiku devuelve algo incompleto o contradictorio, repítela con `model: "sonnet"`.
- Pide conclusiones con `ruta:línea`, no archivos enteros. Lo que marque como «requiere análisis» lo resuelves tú o el `Explore` con Sonnet.
- Si queda una decisión que le corresponde al usuario, pregúntasela ahora, antes de repartir.

## 2. Planear

Escribe el plan en tu respuesta, corto:
- **Pasos:** cada uno con sus archivos, lo que debe quedar hecho (criterio de aceptación) y la comprobación que lo demuestra.
- **Orden:** lo que depende de otro paso va después. Por ejemplo, la migración y los tipos van antes que la app.
- **Paralelo:** dos pasos van en paralelo solo si no tocan los mismos archivos.

## 3. Repartir

Lanza un `implementer` por paso, o por grupo de pasos que tocan los mismos archivos. Cada agente empieza sin tu contexto, así que su encargo lo lleva todo:
- el objetivo y por qué;
- los archivos que puede tocar, y que no toque otros;
- las reglas de `CLAUDE.md` que aplican, citadas, no «sigue CLAUDE.md»;
- lo que encontró `Explore`, con rutas y líneas;
- el criterio de aceptación y las comprobaciones que debe ejecutar;
- qué debe reportar: archivos cambiados, comprobaciones con su resultado y dudas.

## 4. Revisar

- **Diff:** lee el diff de cada paso con `git diff`. No te fíes del resumen del agente.
- **Comprobaciones** (las ejecutas tú):
  - siempre: `pnpm typecheck`, `pnpm lint`, `pnpm test` y `pnpm build`;
  - si hay migración: `pnpm supabase:test:local`;
  - si cambia una pantalla o una acción: `pnpm test:e2e` (ver «Frontend» y «Avisos de herramientas» en `CLAUDE.md`).
- **Capturas:** si cambia una pantalla, ejecuta la e2e con `E2E_SCREENSHOTS` y abre tú (Read) las capturas de esa pantalla: escritorio y móvil, claro y oscuro. No te fíes del «se ve bien» de un agente ni de que la e2e pase: comprueba textos y elementos, no el aspecto.
- **Revisores:** pasa los que pide `CLAUDE.md`; a `ui-ux-reviewer`, con la carpeta de capturas.
- **Correcciones:** devuélveselas al mismo `implementer` (SendMessage) con el hallazgo y dónde está. No las corriges tú.

## Atasco

`implementer` está atascado si falla dos veces en lo mismo o devuelve algo que no avanza. Entonces:
1. Explícale el problema una vez más, con la causa concreta: archivo, línea y error.
2. Si vuelve a fallar, escribe tú el arreglo mínimo y dilo en el resumen final.

## 5. Entregar

- Los cambios quedan **sin commit**: el usuario los revisa en git («Forma de trabajar» en `CLAUDE.md`).
- Resume qué se hizo, qué se comprobó y qué no.
- Propón el mensaje de commit según «Commits» en `CLAUDE.md`: asunto `tipo(ámbito): descripción` en imperativo, y en el cuerpo `Why:`, `What:` y `Verificado:`.
- **Evalúa a los agentes en una línea:** qué agente falló o se quedó corto, y en qué. Si un tipo de tarea falla a menudo con Haiku, súbela a Sonnet en la tabla de «Quién hace qué». Si Sonnet la resuelve siempre a la primera, puedes probarla con Haiku. Así la tabla mejora con el uso.
