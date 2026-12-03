-- Placeholders so the API types do not require the key on insert: assign_project_key always
-- replaces them, and the check makes sure a placeholder never stays.
alter table public.research_projects
  alter column key_number set default 0,
  alter column key set default '',
  add constraint research_projects_key_assigned check (key_number > 0 and key <> '');
