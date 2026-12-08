-- CON-1, question 1: where and when the user's decision was applied (2026-12-07). The result is recorded later,
-- once the user has used it in production. Run after 2026-12-07_con-1-q1-decision.sql.
-- Run with research/run-as-owner.mjs (see its header). Each statement checks how many rows it wrote.

update public.knowledge_questions
set applied_in = 'Commit 0311255: toasts al guardar sin cambiar de página (src/shared/ui/toast.tsx), aviso en la página tras crear y borrar (src/shared/ui/redirect-notice.tsx, src/shared/notices.ts) y «Guardado a las HH:MM» donde nada más muestra el guardado (src/shared/ui/form.tsx)',
    applied_on = '2026-12-07'
where position = 1 and project_id = (select id from public.research_projects where key = 'CON-1')
  and decision is not null and applied_in is null;
get diagnostics n = row_count; if n <> 1 then raise exception 'application: % rows', n; end if;

if (select status from public.v_knowledge_questions
    where position = 1 and project_id = (select id from public.research_projects where key = 'CON-1')) <> 'applied' then
  raise exception 'question 1 should be applied';
end if;
