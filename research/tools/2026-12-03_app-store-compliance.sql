-- Evaluation of mjmirza/app-store-compliance for the user's app repos (global scope, 2026-12-03),
-- in project HER-1. Not installed yet, so no adoption is recorded.
-- Run with research/run-as-owner.mjs (see its header). owner_id comes from auth.uid().
-- Each statement checks how many rows it wrote; any mismatch aborts all.

insert into public.tools (name, kind, repo_url, license, maintainer, notes) values (
  'mjmirza/app-store-compliance', 'plugin', 'https://github.com/mjmirza/app-store-compliance',
  'OpenRoots Agent License 2.3 (LicenseRef-OpenRoots-ORA-2.3)', 'Mirza Iqbal',
  'Auditoría previa a publicar en la App Store y Google Play: checklist, patrones de rechazo, cambios de 2026 con fecha y fuente, y un analizador que puede bloquear la subida. No oficial.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, conditions, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = 'mjmirza/app-store-compliance'),
  null,
  '¿Sirve para aprender a publicar apps en Google Play y la App Store, y para usarla en mis repos de apps?',
  'completed', 'f6cb4a7de70c08f76599d7fe1536b8597481343a', '2026-12-03',
  'adopt_with_conditions',
  'Instalar la variante sin hooks (directory/app-store-compliance, solo la skill), fijada a una versión, en cada repo de app o de forma global. El hook que bloquea la subida, solo en el repo de una app, nunca global. Confirmar cada fecha o número en la página oficial que enlaza antes de publicar. Leer el texto canónico de la licencia antes de copiar su contenido a un repo. No aplica a research_lab.',
  'Del analizador solo se revisaron la cabecera, cuándo se activa y que no hace llamadas de red; no se ejecutó. No se leyó PLUGIN-PRIVACY.md ni el texto canónico de la licencia. Se contrastaron 3 reglas con las páginas oficiales; el requisito del SDK de iOS 27 desde abril de 2027 no se pudo confirmar.',
  'adopt_with_conditions', '2026-12-03',
  'Confirmado por el usuario: adoptar con condiciones, para sus repos de apps.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = 'mjmirza/app-store-compliance')
     and revision = 'f6cb4a7de70c08f76599d7fe1536b8597481343a'),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'favorable', 'read',
   'Licencia no estándar (OpenRoots Agent License 2.3): gratis para particulares y para empresas por debajo de 20 M USD de ingresos anuales; no concede el entrenamiento de IA, sí leerla y consultarla.',
   'LICENSE:1-30'),
  ('maintenance', 'favorable', 'read',
   '165 commits desde junio de 2026, 93 en noviembre y el último el 03/12/2026. 108 son del autor principal.',
   'git log --format=%ad --date=format:%Y-%m | sort | uniq -c; git shortlog -sn HEAD'),
  ('footprint', 'unfavorable', 'read',
   'El plugin principal instala un hook PreToolUse en cada comando de Bash o PowerShell, con un script de 448 KB que necesita bash y Python. La variante directory/ no trae hooks: solo la skill.',
   '.claude-plugin/plugin.json, directory/app-store-compliance/.claude-plugin/plugin.json, agent-os/hooks/app-store-compliance-guard.sh'),
  ('security', 'favorable', 'read',
   'El hook es un analizador estático: sale al momento si el comando no publica, y solo bloquea (exit 2) las subidas con riesgos críticos (fastlane deliver/supply, gradlew, scripts de publicación).',
   'agent-os/hooks/app-store-compliance-guard.sh:228-358, :9064'),
  ('privacy', 'favorable', 'read',
   'El hook no hace llamadas de red (ni curl ni wget) y la skill es texto.',
   'grep -cE ''curl |wget '' agent-os/hooks/app-store-compliance-guard.sh = 0'),
  ('cost', 'favorable', 'read',
   'La skill solo se activa al hablar de publicar una app o de un rechazo, y su contenido (unas 800 líneas de docs más referencias) se carga al usarla.',
   'directory/app-store-compliance/skills/app-store-compliance/SKILL.md:1-4'),
  ('overlap', 'favorable', 'observed',
   'Ninguna herramienta del inventario cubre la publicación en tiendas de apps.',
   'v_tool_inventory, 03/12/2026'),
  ('fit', 'favorable', 'observed',
   'Para aprender y evitar rechazos: checklist, patrones de rechazo y cambios de 2026 con fecha y fuente. Tres reglas coinciden con las páginas oficiales (API 36 en Google Play desde el 31/08/2026; borrar la cuenta desde la app, 5.1.1(v); Xcode 26 desde abril de 2026); el SDK de iOS 27 desde abril de 2027 no se confirmó. Cubre en parte el proceso completo (firma, cuentas, 12 probadores durante 14 días). No oficial.',
   'support.google.com/googleplay/android-developer/answer/11926878; developer.apple.com/app-store/review/guidelines; developer.apple.com/news/upcoming-requirements')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = 'mjmirza/app-store-compliance') is distinct from array[8, 7, 1, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
