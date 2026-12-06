-- Base UI in research_lab (2026-12-06), after the user's clarification: from shadcn/ui only the anatomy is
-- taken, and the anatomy adapts. Button is a native <button> again; Base UI stays for the one button whose
-- behavior the HTML does not give (SubmitButton). Corrects 2026-12-06_base-ui-tailwind-merge.sql.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

update public.tool_evaluations
set conditions = 'Fijado a 1.9.0. Solo para el comportamiento que el HTML no da (hoy, SubmitButton, que sigue enfocable mientras envía; después, menús, diálogos o selects). Lo que el HTML ya hace queda nativo y de servidor (Button es un <button>). No useRender en componentes de servidor (exige hooks). Antes de usar un primitivo, leer su documentación en node_modules/@base-ui/react/docs/react. Si la app tiene CSP, CSPProvider con nonce.',
    limitations = 'Solo se usa el botón de Base UI en SubmitButton. No se midió cuánto JavaScript añade al navegador.',
    notes = 'El usuario pidió adoptar la anatomía de shadcn/ui, no sus componentes: uno suyo solo se copia si es complejo, ya está resuelto y de verdad hace falta, y la anatomía se adapta (un botón de servidor y otro de cliente si hace falta). Fuera de research_lab: en shots-bar (ya usa shadcn/ui) sirve para elegir la variante con Base UI; en calfit (React Native) no aplica.'
where tool_id = (select id from public.tools where name = 'mui/base-ui') and revision = '1.9.0';
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

update public.tool_checks
set statement = 'Es la base de la variante de shadcn/ui cuya anatomía copia el usuario, admite React 19 y trae su documentación en el paquete para el agente. useRender exige hooks, así que no sirve en los componentes de servidor: ahí se usan las variantes exportadas.'
where criterion = 'fit'
  and evaluation_id = (select id from public.tool_evaluations
                       where tool_id = (select id from public.tools where name = 'mui/base-ui') and revision = '1.9.0');
get diagnostics n = row_count; if n <> 1 then raise exception 'fit check: % rows', n; end if;

update public.tool_adoptions
set notes = 'Solo SubmitButton (src/shared/ui/form.tsx), el botón que sigue enfocable mientras envía, con las buttonVariants de Button, que es un <button> nativo. La anatomía está en CLAUDE.md, «Anatomía de un componente compartido».'
where tool_id = (select id from public.tools where name = 'mui/base-ui')
  and workspace_id = (select id from public.workspaces where name = 'research_lab');
get diagnostics n = row_count; if n <> 1 then raise exception 'adoption: % rows', n; end if;
