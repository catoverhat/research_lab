-- Linting and folder rules for research_lab (2026-12-04), in project HER-1: why not ESLint (a conclusion),
-- the adoption of Biome (adopted directly, no evaluation, by the user's decision) and the validation of
-- WebDevSimplified's feature-folder rules, adopted in part through Biome.
-- Run with research/run-as-owner.mjs (see its header). owner_id comes from auth.uid().
-- Each statement checks how many rows it wrote; any mismatch aborts all.

insert into public.findings (project_id, statement, evidence_level) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  'ESLint no puede analizar un proyecto con TypeScript 7: typescript-eslint (8.74) exige TypeScript <6.1, y el paquete typescript 7.0.2 ya no trae la API de JavaScript (require("typescript").createSourceFile no existe). En research_lab se usa Biome, que no depende de TypeScript. En un repo con TypeScript 5 o 6 (por ejemplo shots-bar), ESLint sigue siendo posible.',
  'confirmed'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'finding: % rows', n; end if;

insert into public.tools (name, kind, repo_url, license, maintainer, notes) values
  ('biomejs/biome', 'cli', 'https://github.com/biomejs/biome', 'MIT OR Apache-2.0', 'Biome',
   'Linter y formateador para JavaScript, TypeScript, JSON y CSS en un binario, sin depender de TypeScript. Next 16 lo ofrece como alternativa a ESLint.'),
  ('WebDevSimplified/parity-deals-clone', 'other',
   'https://github.com/WebDevSimplified/parity-deals-clone/tree/feature-folder-structure', 'MIT', 'WebDevSimplified',
   'Rama feature-folder-structure de un clon de demostración (Next 14): estructura por funcionalidades y reglas de qué carpeta puede importar de cuál, comprobadas con ESLint (eslint-plugin-boundaries o eslint-plugin-project-structure). Acompaña a un vídeo.');
get diagnostics n = row_count; if n <> 2 then raise exception 'tools: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, conditions, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'WebDevSimplified/parity-deals-clone'),
  (select id from public.workspaces where name = 'research_lab'),
  '¿Qué reglas de su estructura por funcionalidades aportan a research_lab?',
  'completed', '48c95960cda340248fd6004b72a2441bda22b517', '2026-12-04',
  'partial',
  'Tomar las reglas como lista de lo permitido (lo demás, prohibido), el aislamiento entre funcionalidades, ningún archivo fuera de las carpetas declaradas y las excepciones con su motivo. No sus configuraciones de ESLint (formato de ESLint 8; boundaries v4 no funciona con ESLint 9), ni sus subcarpetas internas, ni los nombres en PascalCase.',
  'No se ejecutó ni se vio el vídeo: se leyeron README.md, .eslintrc.json, independentModules.jsonc, .eslintrc.alt.json y el árbol de src.',
  'partial', '2026-12-04',
  'Confirmado por el usuario: tomar el valor agregado. Aplicado con Biome (biome.jsonc, noRestrictedImports por carpeta) y src/architecture.test.ts; la tabla de dependencias está en docs/architecture.md. «Ningún archivo sin tipo» no tiene equivalente directo en Biome: el test exige que cada carpeta de core y modules tenga su override.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'WebDevSimplified/parity-deals-clone')
     and revision = '48c95960cda340248fd6004b72a2441bda22b517'),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'MIT.', 'LICENSE:1-3'),
  ('maintenance', 'unfavorable', 'read',
   'Rama de demostración: 17 commits, el último del 29/10/2025 (README). La app es de 2024: Next 14, React 18 y ESLint 8.',
   'git log --oneline | wc -l; package.json'),
  ('footprint', 'unfavorable', 'read',
   'Sus reglas dependen de ESLint y de uno de dos plugins; research_lab no tenía ESLint.',
   'package.json (devDependencies); README.md:5-23'),
  ('security', 'favorable', 'read',
   'Solo se toman reglas de configuración; no se instala ni se ejecuta nada suyo.',
   '.eslintrc.json; independentModules.jsonc'),
  ('privacy', 'favorable', 'inferred',
   'No se adopta código suyo, así que no afecta a los datos.', null),
  ('cost', 'favorable', 'inferred',
   'Gratis; aplicarlo cuesta escribir las reglas en biome.jsonc.', null),
  ('overlap', 'unfavorable', 'observed',
   'research_lab ya tenía la misma estructura (app, core, modules, shared): lo nuevo son las reglas escritas y comprobadas.',
   'docs/architecture.md, «Frontend» (research_lab)'),
  ('fit', 'favorable', 'read',
   'Sus reglas encajan con las capas de research_lab, que añade core entre shared y modules, y se expresan con overrides de noRestrictedImports en Biome.',
   '.eslintrc.json:46-65; independentModules.jsonc:42-50; biome.jsonc (research_lab)')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

insert into public.tool_adoptions (tool_id, workspace_id, extent, version, adopted_on, notes)
select (select id from public.tools where name = v.tool),
       (select id from public.workspaces where name = 'research_lab'),
       v.extent, v.version, '2026-12-04', v.notes
from (values
  ('biomejs/biome', 'full', '2.6.10',
   'Adoptado sin evaluación previa por decisión del usuario (proyecto joven; se sigue su efectividad). Linter y formateador: pnpm lint (biome check: formato a 80 columnas, reglas de React, Next y accesibilidad, fronteras entre carpetas) y pnpm format. Un hook de Claude Code formatea y revisa cada archivo editado, y el editor formatea con Biome al guardar. ESLint descartado porque no admite TypeScript 7.'),
  ('WebDevSimplified/parity-deals-clone', 'partial', '48c95960cda340248fd6004b72a2441bda22b517',
   'Solo sus reglas de carpetas, aplicadas con Biome y un test de arquitectura; sin sus dependencias ni su configuración de ESLint.')
) as v(tool, extent, version, notes);
get diagnostics n = row_count; if n <> 2 then raise exception 'adoptions: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'WebDevSimplified/parity-deals-clone') is distinct from array[8, 5, 3, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
if (select count(*) from public.v_tool_inventory
    where tool_name in ('biomejs/biome', 'WebDevSimplified/parity-deals-clone')) <> 2 then
  raise exception 'inventory does not have both adoptions';
end if;
