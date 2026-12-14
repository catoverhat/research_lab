-- liquidslr/system-design-notes (2026-12-13), in project HER-1: study notes on Alex Xu's book System Design
-- Interview - An Insider's Guide (volumes 1 and 2), not a tool, recorded as kind 'other' so it is not evaluated
-- again. Evaluated at commit 9d83887 (2026-08-12) for any of the user's projects (global). Read without running
-- anything: README, the chapter list and a sample of claims checked against their public source. Recommendation
-- and decision (the user, the same day): do not adopt it. First evaluation: its known version is the evaluated commit.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

insert into public.tools (name, kind, repo_url, license, maintainer, notes, latest_version, latest_checked_on) values (
  'liquidslr/system-design-notes', 'other', 'https://github.com/liquidslr/system-design-notes', null, 'Gaurav Kumar (liquidslr)',
  'Apuntes de estudio, no una herramienta: resumen en Markdown de los dos volúmenes del libro System Design Interview - An Insider''s Guide, de Alex Xu, en 28 capítulos (limitador de tasa, hashing consistente, almacén clave-valor, chat, YouTube, pagos…) con 82 MB de figuras. Sin licencia.',
  '9d8388721e7231442763ad37398b8d82224aa68f', '2026-12-13'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'liquidslr/system-design-notes'),
  null,
  '¿Me sirven estos apuntes de diseño de sistemas en mis proyectos, actuales o futuros?',
  'completed', '9d8388721e7231442763ad37398b8d82224aa68f', '2026-12-13',
  'reject',
  'Se leyó en el commit 9d83887 sin ejecutar nada: el README, la lista de capítulos y una muestra del contenido (disponibilidad en «nueves», el diseño de Snowflake y la tabla de latencias), comparada con su fuente pública. No se leyeron los 28 capítulos ni se comprobó si las figuras son las del libro.',
  'reject', '2026-12-13',
  'Decidido por el usuario el 13/12/2026: no adoptar. Son apuntes de un libro con derechos y sin licencia, para preparar entrevistas de sistemas a gran escala, y los proyectos del usuario son apps pequeñas sobre Supabase y Vercel. Para estudiar el tema, mejor el libro original. Se registra con tipo other para no evaluarlo otra vez.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'liquidslr/system-design-notes')),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'unfavorable', 'read',
   'Sin licencia: todos los derechos reservados, se puede leer pero no copiar ni reutilizar. Resume un libro con derechos e incluye 82 MB de figuras; no se comprobó si son las del libro.',
   'gh api repos/liquidslr/system-design-notes (license: null); git ls-files (sin LICENSE); README.md:1-4'),
  ('maintenance', 'favorable', 'observed',
   'Cubre los dos volúmenes en 28 capítulos; una persona firma 33 de sus 35 commits, el último del 12/08/2026. La muestra es fiel salvo la tabla de latencias, que dice 2020 cuando sus cifras son de hacia 2012.',
   'git shortlog -sn; git log -1; 02. Back Of the Envelope Estimation/Readme.md; 07. Unique-Id Generator/Readme.md:75-79; gist jboner/2841832 («Latency Comparison Numbers (~2012)»)'),
  ('footprint', 'favorable', 'observed',
   'No hay nada que instalar: se lee en GitHub o en su web.',
   'README.md:4-6'),
  ('security', 'favorable', 'observed',
   'Solo Markdown e imágenes: no se ejecuta nada.',
   'git ls-files'),
  ('privacy', 'favorable', 'observed',
   'No envía nada a ninguna parte.',
   'git ls-files'),
  ('cost', 'favorable', 'observed',
   'Gratis; los libros de los que salen son de pago.',
   'README.md:1-4'),
  ('overlap', 'unfavorable', 'inferred',
   'Es un resumen secundario: la fuente primaria es el libro (ByteByteGo), que se puede leer directamente.',
   'README.md:1-4'),
  ('fit', 'unfavorable', 'inferred',
   'Es preparación de entrevistas para sistemas de millones de usuarios; los proyectos del usuario son apps pequeñas sobre Supabase y Vercel (research_lab, calfit, contract-editor).',
   'Lista de capítulos del README; package.json de los repositorios locales')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'liquidslr/system-design-notes') is distinct from array[8, 5, 3, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
