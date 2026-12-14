-- rtk-ai/rtk (2026-12-13), in project HER-1: a CLI and Claude Code hook that compresses the output of shell commands
-- before the agent reads it, evaluated at master commit b524733 (after v1.3.0) for any of the user's projects (global).
-- Read without running anything: README, INSTALL.md, the Claude Code hook (permission decision), init for Claude,
-- telemetry and the local stores; the research_lab transcripts measured by tool and by command. Recommendation and
-- decision (the user, the same day): do not adopt it. First evaluation of this tool: its known version is the evaluated
-- commit. Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.tools (name, kind, repo_url, license, maintainer, notes, latest_version, latest_checked_on) values (
  'rtk-ai/rtk', 'cli', 'https://github.com/rtk-ai/rtk', 'Apache-2.0 + BUSL-1.1', 'rtk-ai (Patrick Szymkowiak y equipo)',
  'Rust Token Killer. Un binario que comprime la salida de los comandos (tests, diffs, git, grep, ls, linters) antes de que la lea el agente; rtk init -g lo engancha a Claude Code con un hook PreToolUse que reescribe cada comando de Bash. La edición por defecto incluye un motor BUSL-1.1 (pipelines); rtk-oss es solo Apache-2.0. Tiene un proxy opcional y una versión de pago (RTK Pro).',
  'b52473392ef188b86386c35cbb19ea15d17125b9', '2026-12-13'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'rtk-ai/rtk'),
  null,
  '¿Reduce de forma útil los tokens que gastan mis agentes en la salida de comandos, en mis proyectos actuales o futuros?',
  'completed', 'b52473392ef188b86386c35cbb19ea15d17125b9', '2026-12-13',
  'reject',
  'Se leyó en el commit b524733 de master (posterior a v1.3.0, del 30/11/2026) sin ejecutar nada: el README, INSTALL.md, el hook de Claude Code (decisión de permisos), init para Claude, la telemetría y los almacenes locales. No se leyeron el motor BUSL (engine/), el proxy ni los filtros uno por uno. El ahorro en research_lab (un 5 a 7 % del texto que devuelven las herramientas) es una estimación hecha con las transcripciones y los porcentajes que la herramienta declara, no una medida con rtk.',
  'reject', '2026-12-13',
  'Decidido por el usuario el 13/12/2026: no adoptar. Es segura y está bien hecha, pero en research_lab ahorraría poco: la salida de Bash es el 25 % del texto que devuelven las herramientas, la mayor parte son lecturas deliberadas (grep, sed, cat) y los tests ya salen cortos; la de PowerShell (6 %) no la cubre. Para evaluarla otra vez: en un proyecto donde dominen logs largos de tests o compilación (Gradle, cargo, Expo), o si cubre la herramienta PowerShell de Claude Code; antes de adoptarla, probar una semana rtk-oss fijado y medir con rtk gain.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'rtk-ai/rtk')),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'El CLI es Apache-2.0. La edición por defecto enlaza un motor BUSL-1.1, gratis en producción pero no para ofrecerlo como producto o servicio a terceros; la edición rtk-oss es solo Apache-2.0.',
   'LICENSE; engine/LICENSE; README.md:290-337'),
  ('maintenance', 'favorable', 'observed',
   'Muy activa y con muchos autores: 89790 estrellas, 151 autores en seis meses (el primero con el 35 % de los commits) y 246 commits en el último mes; v1.3.0 es del 30/11/2026. Pero tiene 11 meses y 1786 issues abiertos.',
   'gh api repos/rtk-ai/rtk; git shortlog y git rev-list desde el 13/06/2026; git log del último mes'),
  ('footprint', 'favorable', 'read',
   'Un solo binario. init -g pide permiso antes de tocar ~/.claude/settings.json, guarda una copia y tiene --dry-run; además escribe ~/.claude/RTK.md (453 bytes) y añade @RTK.md al CLAUDE.md global. Guarda su historial en una SQLite local.',
   'src/hooks/init/claude.rs:61-125,235-392; hooks/rtk-awareness.md; INSTALL.md:55-59'),
  ('security', 'favorable', 'read',
   'El hook respeta las reglas de permisos del usuario: una regla deny gana siempre, y solo aprueba si una regla allow del usuario ya cubre el comando; sin regla deja la decisión a Claude Code. No reescribe comandos con sustitución ni redirecciones a archivos. Se instala con winget, que permite fijar la versión.',
   'src/hooks/decision.rs:156-190; src/hooks/hook_cmd.rs:268-275,707-768; src/hooks/permissions.rs:181-193,454-457'),
  ('privacy', 'favorable', 'read',
   'La telemetría necesita consentimiento explícito y sin él no envía nada. En local guarda los comandos 90 días y la salida completa de lo que recorta 30 días (hasta 200 entradas); las transcripciones de Claude Code ya guardan esa misma salida en la máquina.',
   'src/core/telemetry.rs:652-685; src/core/tracking.rs:10,613-671; src/core/retriever.rs:18-20,53-59; README.md:286'),
  ('cost', 'favorable', 'read',
   'Gratis. Añade unos 450 bytes de instrucciones (RTK.md) a cada sesión. La pista de RTK Pro es una línea local en rtk gain, una vez al día como mucho, y se apaga en config.toml.',
   'hooks/rtk-awareness.md; src/analytics/gain.rs:2045-2073; README.md:122'),
  ('overlap', 'favorable', 'inferred',
   'Ninguna herramienta que usa el usuario comprime la salida de los comandos.',
   'Las skills, agentes y hooks de research_lab y de ~/.claude'),
  ('fit', 'unfavorable', 'observed',
   'En las 15 sesiones de research_lab desde el 01/12/2026, Bash devolvió el 25 % del texto de las herramientas y PowerShell el 6 %, que rtk no cubre (para Claude Code solo engancha Bash). De la salida de Bash, un tercio son lecturas deliberadas (grep, sed, cat: cat pasa entera y sed no se toca) y solo otro tercio está en comandos que rtk recorta (git diff, status y log, grep, ls, pnpm); los tests ya salen cortos (pnpm -s, el 2 %). Con su recorte declarado del 60 al 90 %, el ahorro sería de un 5 a 7 % del texto de las herramientas, y grep y git diff, lo que leen los revisores, llegarían recortados.',
   'Transcripciones de Claude Code de research_lab (texto de los resultados, por herramienta y por comando); src/hooks/constants.rs:21-24; src/discover/rules.rs:128-143; src/lib.rs:202-204; README.md:136-145')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'rtk-ai/rtk') is distinct from array[8, 7, 1, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
