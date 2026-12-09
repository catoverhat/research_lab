# Skills de terceros

`react-best-practices` y `web-design-guidelines` son copias de [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) en el commit `5a37a6329fbad3666c3207392a6a7c0110e92efb` (2026-11-20). Licencia MIT, de Vercel.

- De `react-best-practices` se omite `AGENTS.md`, que es la compilación de `rules/` y no añade contenido.
- `web-design-guidelines/references/command.md` coincide con el SHA-256 que declara su `SKILL.md` (con saltos de línea LF).
- Se revisaron enteras antes de copiarlas. Al actualizarlas, vuelve a leerlas: es contenido externo que los agentes siguen como instrucciones.

Las usan `.claude/agents/nextjs-reviewer.md` y `.claude/agents/ui-ux-reviewer.md`. Si una regla choca con `CLAUDE.md`, manda `CLAUDE.md`.

# Rúbrica de UX

`docs/design/ux-rubric.md` adapta `skill/reference/critique-rubric.md` y `skill/reference/harden.md` de [pbakaus/impeccable](https://github.com/pbakaus/impeccable) en el commit `d94baf8aebc4a470f0e81cddcb0795d7bf4b76a8` (2026-12-07). Licencia [Apache-2.0](https://github.com/pbakaus/impeccable/blob/d94baf8aebc4a470f0e81cddcb0795d7bf4b76a8/LICENSE), de Paul Bakaus. Su `NOTICE.md` no atribuye esos dos archivos a terceros.

- Cambios: traducida, gravedad de NN/g en lugar de P0–P3, sin el veredicto de dirección visual, personas adaptadas y fuera lo que no aplica a una app solo en español. La lista completa está en la cabecera de la rúbrica.
- La usan `.claude/agents/ux-auditor.md` (entera) y `.claude/agents/ui-ux-reviewer.md` (los estados). Al actualizarla, vuelve a leer los dos archivos de origen y anota el commit nuevo.

# Criterios de estructura, textos y tipografía

`.claude/agents/ui-ux-reviewer.md` («Estructura, textos y tipografía») adapta `skill/reference/clarify.md`, `distill.md`, `layout.md` y `typeset.md` de [pbakaus/impeccable](https://github.com/pbakaus/impeccable), en el mismo commit `d94baf8aebc4a470f0e81cddcb0795d7bf4b76a8`, con su licencia Apache-2.0 (2026-12-09). Su `NOTICE.md` tampoco atribuye esos cuatro archivos a terceros.

- Cambios: traducidos y resumidos en nueve criterios. Quedan fuera deshacer en vez de confirmar, no anidar tarjetas, el mínimo de 16 px (decidido por el usuario), lo de traducción y carga de fuentes, el detector y los parámetros del modo live.
- Se eligieron con una prueba frente a la revisión sin ellos: `docs/design/tools-ux-test-results.md`. Al actualizarlos, mira antes si los cuatro archivos cambiaron desde ese commit: el 09/12/2026, `main` iba 463 commits por delante y ninguno los tocaba.
