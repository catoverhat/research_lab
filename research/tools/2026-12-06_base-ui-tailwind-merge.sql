-- Base UI and tailwind-merge (2026-12-06), in project HER-1: the component anatomy of shadcn/ui (Base UI
-- flavor), adapted to research_lab. The user asked to adopt the anatomy; these are the two dependencies it needs.
-- Run with research/run-as-owner.mjs (see its header). owner_id comes from auth.uid().
-- Each statement checks how many rows it wrote; any mismatch aborts all.

insert into public.tools (name, kind, repo_url, license, maintainer, notes) values
  ('mui/base-ui', 'library', 'https://github.com/mui/base-ui', 'MIT', 'MUI',
   'Componentes de React sin estilos (botón, menú, diálogo, select, popover…) que dan el comportamiento y la accesibilidad; shadcn/ui los usa en su variante con Base UI. Trae su documentación en el paquete (docs/react).'),
  ('dcastil/tailwind-merge', 'library', 'https://github.com/dcastil/tailwind-merge', 'MIT', 'Dany Castillo',
   'Une clases de Tailwind y resuelve los choques (px-4 + px-2 deja px-2): es la mitad de cn en shadcn/ui.');
get diagnostics n = row_count; if n <> 2 then raise exception 'tools: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, conditions, limitations, decision, decided_on, notes
) values
(
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'mui/base-ui'),
  (select id from public.workspaces where name = 'research_lab'),
  '¿Sirve como base de comportamiento de los componentes compartidos, con la anatomía de shadcn/ui adaptada?',
  'completed', '1.9.0', '2026-12-06',
  'adopt_with_conditions',
  'Fijado a 1.9.0. Solo en componentes con comportamiento (Button ahora; menús y diálogos después), que llevan "use client". Los componentes solo visuales no usan useRender (exige hooks, es decir, cliente): dan su aspecto a otro elemento con sus variantes exportadas. Antes de usar un primitivo, leer su documentación en node_modules/@base-ui/react/docs/react. Si la app tiene CSP, CSPProvider con nonce.',
  'Solo se usa el botón. No se midió cuánto JavaScript añade al navegador. Los enlaces no pueden ser un Button (su propia guía): llevan buttonVariants.',
  'adopt_with_conditions', '2026-12-06',
  'El usuario pidió adoptar la anatomía de shadcn/ui con Base UI, adaptada a research_lab. Fuera de research_lab: en shots-bar (ya usa shadcn/ui) sirve para elegir la variante con Base UI; en calfit (React Native) no aplica.'
),
(
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'dcastil/tailwind-merge'),
  (select id from public.workspaces where name = 'research_lab'),
  '¿Sirve para que el className de quien usa un componente gane cuando choca con sus clases?',
  'completed', '3.7.3', '2026-12-06',
  'adopt_with_conditions',
  'Fijado a 3.7.3 y solo a través de cn (src/shared/ui/cn.ts); Biome no deja importar cx fuera de ese archivo. Si se añaden tamaños de texto propios al tema, comprobar que no se confunden con colores (extendTailwindMerge).',
  'Probado con nuestros tokens en diez casos; no se midió su coste al pintar (usa una caché).',
  'adopt_with_conditions', '2026-12-06',
  'El usuario pidió adoptar la anatomía de shadcn/ui, que une las clases con cn. Fuera de research_lab: shots-bar ya lo usa.'
);
get diagnostics n = row_count; if n <> 2 then raise exception 'evaluations: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select e.id from public.tool_evaluations e join public.tools t on t.id = e.tool_id
   where t.name = v.tool and e.revision = v.revision),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  -- Base UI
  ('mui/base-ui', '1.9.0', 'license', 'favorable', 'read',
   'MIT.',
   '@base-ui/react 1.9.0 package/LICENSE y package.json (license)'),
  ('mui/base-ui', '1.9.0', 'maintenance', 'favorable', 'read',
   'Del equipo de MUI. La 1.0.0 salió el 11/12/2025 y desde entonces una versión menor al mes; la 1.9.0, del 09/10/2026.',
   'npm view @base-ui/react time maintainers repository'),
  ('mui/base-ui', '1.9.0', 'footprint', 'favorable', 'read',
   '10,4 MB sin comprimir, pero cada componente tiene su propia entrada (@base-ui/react/button) y solo entra en el paquete lo que se importa. Depende de @base-ui/utils, floating-ui y use-sync-external-store; date-fns es opcional.',
   'npm view @base-ui/react@1.9.0 dependencies peerDependenciesMeta dist.unpackedSize'),
  ('mui/base-ui', '1.9.0', 'security', 'favorable', 'read',
   'Ningún script de instalación, ni en @base-ui/react ni en @base-ui/utils. Algunos componentes insertan <style> (barras de desplazamiento): con una CSP estricta necesitan nonce.',
   'package/package.json (scripts) de @base-ui/react 1.9.0 y @base-ui/utils 0.5.0; package/docs/react/utils/csp-provider.md'),
  ('mui/base-ui', '1.9.0', 'privacy', 'favorable', 'read',
   'Sin telemetría ni peticiones de red en su código.',
   'package/**/*.js de @base-ui/react 1.9.0 y @base-ui/utils 0.5.0 (sin telemetry, sendBeacon, fetch ni XMLHttpRequest)'),
  ('mui/base-ui', '1.9.0', 'cost', 'favorable', 'inferred',
   'Gratis. Cada componente que lo usa es de cliente y envía su JavaScript al navegador; por eso los visuales siguen sin él.',
   null),
  ('mui/base-ui', '1.9.0', 'overlap', 'favorable', 'observed',
   'No hay otra librería de comportamiento en el proyecto: el menú del móvil y la confirmación de borrar están hechos a mano.',
   'package.json; src/shared/ui/mobile-menu.tsx; src/shared/ui/form.tsx (DeleteButton) (research_lab)'),
  ('mui/base-ui', '1.9.0', 'fit', 'favorable', 'read',
   'Es la base de la variante de shadcn/ui que el usuario quiere copiar, admite React 19 y trae su documentación en el paquete para el agente. useRender exige hooks, así que no sirve en los componentes de servidor: ahí se usan las variantes exportadas.',
   'package/docs/react/components/button.md, utils/use-render.md; internals/useRenderElement.js (useMergedRefs) de @base-ui/react 1.9.0'),
  -- tailwind-merge
  ('dcastil/tailwind-merge', '3.7.3', 'license', 'favorable', 'read',
   'MIT.',
   'tailwind-merge 3.7.3 package/LICENSE.md y package.json (license)'),
  ('dcastil/tailwind-merge', '3.7.3', 'maintenance', 'favorable', 'read',
   'De Dany Castillo. La 3.0 (Tailwind 4) salió el 30/01/2025; la 3.6 en mayo y la 3.7 en septiembre de 2026.',
   'npm view tailwind-merge time'),
  ('dcastil/tailwind-merge', '3.7.3', 'footprint', 'favorable', 'read',
   'Sin dependencias, 1,1 MB sin comprimir.',
   'npm view tailwind-merge@3.7.3 dependencies dist.unpackedSize'),
  ('dcastil/tailwind-merge', '3.7.3', 'security', 'favorable', 'read',
   'Ningún script de instalación: los de package.json son de desarrollo y publicación.',
   'tailwind-merge 3.7.3 package/package.json (scripts)'),
  ('dcastil/tailwind-merge', '3.7.3', 'privacy', 'favorable', 'read',
   'Sin telemetría ni peticiones de red.',
   'tailwind-merge 3.7.3 package/**/*.js (sin telemetry, fetch ni XMLHttpRequest)'),
  ('dcastil/tailwind-merge', '3.7.3', 'cost', 'favorable', 'inferred',
   'Gratis. Une clases al pintar, con caché.',
   null),
  ('dcastil/tailwind-merge', '3.7.3', 'overlap', 'favorable', 'observed',
   'cx solo une clases y no resuelve choques: hasta ahora funcionaba porque las clases compartidas vivían en @layer components y cualquier utilidad les ganaba. Con las variantes como utilidades en cva, hace falta.',
   'src/app/globals.css (@layer components) (research_lab)'),
  ('dcastil/tailwind-merge', '3.7.3', 'fit', 'favorable', 'observed',
   'Une bien nuestros tokens sin configurar nada: color frente a tamaño (text-xs text-on-surface-variant + text-error deja text-xs text-error), fondos, bordes, fuentes propias, padding y variantes como print:hidden.',
   'prueba del 06/12/2026 con twMerge (diez casos) (research_lab)')
) as v(tool, revision, criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 16 then raise exception 'checks: % rows', n; end if;

insert into public.tool_adoptions (tool_id, workspace_id, extent, version, adopted_on, notes) values
  ((select id from public.tools where name = 'mui/base-ui'),
   (select id from public.workspaces where name = 'research_lab'),
   'partial', '1.9.0', '2026-12-06',
   'Solo el botón (src/shared/ui/button.tsx). La anatomía está en CLAUDE.md, «Anatomía de un componente compartido».'),
  ((select id from public.tools where name = 'dcastil/tailwind-merge'),
   (select id from public.workspaces where name = 'research_lab'),
   'full', '3.7.3', '2026-12-06',
   'A través de cn (src/shared/ui/cn.ts), en todo src/.');
get diagnostics n = row_count; if n <> 2 then raise exception 'adoptions: % rows', n; end if;

-- Final check
if (select array_agg(tool_name || ':' || array_to_string(array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check], ',') order by tool_name)
    from public.v_tool_evaluation_summary
    where tool_name in ('dcastil/tailwind-merge', 'mui/base-ui'))
   is distinct from array['dcastil/tailwind-merge:8,8,0,0,0,0', 'mui/base-ui:8,8,0,0,0,0'] then
  raise exception 'summary does not match';
end if;
if (select count(*) from public.v_tool_inventory where tool_name in ('mui/base-ui', 'dcastil/tailwind-merge')) <> 2 then
  raise exception 'inventory does not have the adoptions';
end if;
