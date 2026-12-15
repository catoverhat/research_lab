---
name: capturas
description: Procesa las capturas de productos con fotos que esperan en hosted, una a una. Lee sus fotos, propone el producto, su precio y su nutrición, espera la confirmación y lo guarda todo junto. Úsala con /capturas o cuando se pida trabajar, procesar o leer las capturas pendientes o los productos nuevos.
---

# Capturas

Las reglas viven en [docs/product-capture.md](../../../docs/product-capture.md) («Cómo se procesa» y «Decisiones») y en «Reglas de datos» de `CLAUDE.md`. Léelas antes de empezar. Aquí están los pasos y los comandos, que se probaron el 14/12/2026.

Los datos reales están en **hosted**: local solo tiene datos de prueba. Los comandos `pnpm` van en **PowerShell**, que es como se probaron. En Git Bash, `MSYS_NO_PATHCONV=1` rompe pnpm (`Cannot find module …\corepack\dist\pnpm.js`).

## 1. Listar

```powershell
pnpm exec supabase db query --file .claude/skills/capturas/pendientes.sql --read-only --remote
```

Sin `--read-only`, el CLI se niega en modo agente. Lo que devuelve:

- `captures`: las `pending` (para procesar), las `needs_review` (avísalas, no las proceses sin que lo pidan) y las `uploading` de hace más de una hora (subida rota: avisa). Cada una trae `owner_id`, `files` (los archivos que hay en el bucket) y `captured_on`, la fecha de la captura en hora de Santo Domingo (`created_at` es UTC: una captura de la noche cae en el día siguiente).
- `folders_without_row`: carpetas del bucket sin captura. Avisa a la persona y no las toques.

Si no hay nada pendiente, dilo y termina.

## 2. Por cada captura pendiente, una cada vez

1. **Descarga solo sus fotos.** No crees la carpeta antes: si existe, `cp` mete las fotos en una subcarpeta con el id.

   ```powershell
   pnpm exec supabase storage cp -r --experimental ss:///product-captures/<owner_id>/<id> research/captures/inbox/producto-<N> --remote
   ```

   `inbox/` está ignorada por git. Si responde `502` o `StorageAuthTokenError` con `retryable`, espera un minuto y repite.
2. **Lee** las fotos con Read. Todas son del mismo producto. El código de barras es el del paquete si se lee; si no, el de la etiqueta de la góndola. Si los dos se leen y no coinciden, usa el del paquete y guarda el de la góndola en las notas del precio, tal como viene.
3. **Busca** si ya existe, con una consulta `--read-only` sobre `public.products` por `barcode` y por marca, nombre y tamaño. Si existe, solo se añade el precio.
4. **Propón**, en una tabla: marca, nombre, tamaño y unidad, código de barras, ingrediente (si es comida), precio, proveedor y fecha, y la nutrición con su base. Debajo, lo que no se sabe, como preguntas:
   - El proveedor sale de la captura (`supplier`). Si no lo trae, pregúntalo, y usa el nombre que ya existe en `public.suppliers` (por ejemplo «Supermercados Nacional»).
   - La fecha del precio es `captured_on`. La fecha de la etiqueta va en las notas del precio («Etiqueta de la góndola con fecha 29/10/2026.»), sin interpretarla.
   - El precio es el habitual. La rebaja va en las notas, con sus fechas.
   - El nombre del ingrediente lo decide la persona: propón uno y pregunta.
   - Lo que no se lee queda `null`. No lo inventes.
5. **Espera la confirmación.** La persona puede corregir, completar, mandarla a revisar o descartarla.
6. **Escribe** `research/captures/<captured_on>_producto-<N>.sql` tomando como modelo `research/captures/2026-12-14_producto-2.sql`: ingrediente (`on conflict do nothing`), producto, `add_product_price`, una fuente `label` con la etiqueta copiada en `citation`, la nutrición y, al final, la captura a `processed` **solo si sigue en `pending`**, comprobado con `get diagnostics n = row_count`. Arriba, en un comentario, lo que decidió la persona.
   - Para mandarla a revisar o descartarla, el cuerpo es solo el `update` a `needs_review` o `discarded`, con `outcome_note` (lo que falta o el motivo; la base lo exige) y la misma comprobación de `n`.
7. **En seco, en hosted.** Siempre acaba con un error que deshace todo; lo esperado es `DRY RUN OK, nothing saved`:

   ```powershell
   $s = "<scratchpad>"
   node research/run-as-owner.mjs <owner_id> research/captures/<archivo>.sql "$s\dry.sql" --dry-run
   pnpm exec supabase db query --file "$s\dry.sql" --remote --yes
   ```

   Puedes preparar y probar en seco varias capturas, y pedir una sola aprobación para todas.
8. **Guarda**, solo con la aprobación explícita de la persona: lo mismo sin `--dry-run`. Comprueba el resultado con una consulta `--read-only` (captura `processed`, producto, precio, proveedor y nutrición).
9. **Borra** `research/captures/inbox/producto-<N>` y pasa a la siguiente.

Si la persona dice «para», termina: lo que no se tocó sigue pendiente.

## 3. Al terminar

- Resumen: procesadas, por revisar y descartadas, con lo que quedó sin dato.
- Los `.sql` quedan sin confirmar. Propón el mensaje según «Commits» de `CLAUDE.md`, en un solo commit `docs(products): record …`, con lo ejecutado en hosted en `Verificado:`.
- Si algo de este proceso se aprendió o cambió (un comando, un fallo de la herramienta, una decisión de la persona), añádelo aquí o en `docs/product-capture.md`, donde corresponda.
