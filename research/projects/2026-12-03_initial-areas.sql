-- Initial areas (docs/nomenclature.md) and their assignment to the two existing projects.
-- Run with research/run-as-owner.mjs (see its header). owner_id comes from auth.uid().
-- Each statement checks how many rows it touched; any mismatch aborts all.

insert into public.areas (name, notes) values
  ('Comida y bebida', 'Lo que se cocina o prepara para comer o beber. Ver docs/nomenclature.md.'),
  ('Software', 'Herramientas y dependencias de software. Ver docs/nomenclature.md.');
get diagnostics n = row_count; if n <> 2 then raise exception 'areas: % rows', n; end if;

update public.research_projects
set area_id = (select id from public.areas where name = 'Comida y bebida')
where key = 'ALI-1' and title = 'Optimización experimental del chocolate a la taza';
get diagnostics n = row_count; if n <> 1 then raise exception 'ALI-1: % rows', n; end if;

update public.research_projects
set area_id = (select id from public.areas where name = 'Software')
where key = 'HER-1' and title = 'Validación de herramientas';
get diagnostics n = row_count; if n <> 1 then raise exception 'HER-1: % rows', n; end if;

select count(*) into n from public.v_project_list
where (key = 'ALI-1' and area_name = 'Comida y bebida') or (key = 'HER-1' and area_name = 'Software');
if n <> 2 then raise exception 'v_project_list: % of 2 keys with their area', n; end if;
