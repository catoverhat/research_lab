-- MOCK DATA, local only: made-up tools-module data for the account mock@research-lab.test, so the
-- tools screens (docs/design/tools-project-plan.md) have varied cases. Every tool is invented and every
-- URL is example.com: nothing here describes a real tool. Load it with `node research/mock/load.mjs`.
-- Cases: a tool with 5 evaluations in two scopes, re-evaluations with their baseline, a tool in two
-- projects, only planned, only cancelled, in use while its latest evaluation rejects, a removed
-- adoption, an evaluation without checks, linked and loose findings, and an empty project.
declare
  area uuid;
  p_main uuid;
  p_design uuid;
  p_empty uuid;
begin
  insert into public.areas (name, notes)
  values ('Datos de prueba', 'Cuenta con datos inventados para probar pantallas.')
  returning id into area;

  -- In this order they get HER-1, HER-2 and HER-3 (the key counter is per owner).
  insert into public.research_projects (title, objective, scope, status, module, area_id)
  values ('Elegir dependencias (prueba)', 'Decidir qué herramientas usar en los repos de prueba.',
          'Bibliotecas, CLI, skills, servidores MCP y acciones de GitHub.', 'active', 'tools', area)
  returning id into p_main;
  insert into public.research_projects (title, objective, status, module, area_id)
  values ('Herramientas de diseño (prueba)', 'Elegir las herramientas de interfaz.', 'active', 'tools', area)
  returning id into p_design;
  insert into public.research_projects (title, status, module)
  values ('Proyecto vacío (prueba)', 'planned', 'tools')
  returning id into p_empty;
  if (select array_agg(key order by key) from public.research_projects) is distinct from array['HER-1', 'HER-2', 'HER-3'] then
    raise exception 'unexpected project keys';
  end if;

  insert into public.workspaces (name, repo_url, stack) values
    ('tienda-web', 'https://example.com/tienda-web', 'Next.js'),
    ('app-movil', 'https://example.com/app-movil', 'React Native'),
    ('scripts-datos', 'https://example.com/scripts-datos', 'Python');
  get diagnostics n = row_count; if n <> 3 then raise exception 'workspaces: % rows', n; end if;

  insert into public.tools (name, kind, repo_url, license, maintainer, notes)
  select v.name, v.kind, 'https://example.com/' || v.name, v.license, v.maintainer,
         concat_ws(' ', 'Herramienta inventada (datos de prueba).', v.notes)
  from (values
    ('lintwise', 'library', 'MIT', 'Equipo Lintwise', null),
    ('chartlet', 'library', 'MIT', 'A. Ejemplo', null),
    ('tablecraft', 'library', 'Apache-2.0', 'Tablecraft Labs', null),
    ('datebox', 'library', 'MIT', null, null),
    ('formkit-lite', 'library', 'BSD-3-Clause', 'Formkit', null),
    ('iconset-plus', 'library', 'ISC', 'Iconset', null),
    ('gesture-kit', 'library', 'MIT', 'Gesture', null),
    ('shipit-cli', 'cli', null, null, 'Sin licencia declarada.'),
    ('dbdiff', 'cli', 'MIT', 'B. Ejemplo', null),
    ('snapshotter', 'cli', 'Apache-2.0', 'Snapshotter', null),
    ('notepad-sync', 'app', 'Propietaria', 'Notepad Inc.', null),
    ('pixelmeter', 'app', 'Propietaria', null, null),
    ('mailrelay', 'service', 'Propietaria', 'Mailrelay', null),
    ('uptime-ping', 'service', null, null, 'El servicio cerró.'),
    ('review-buddy', 'skill', 'MIT', 'C. Ejemplo', null),
    ('copy-editor', 'skill', 'GPL-3.0', null, null),
    ('a11y-scout', 'skill', 'Apache-2.0', 'A11y Scout', null),
    ('layout-lab', 'skill', 'Apache-2.0', 'Layout Lab', null),
    ('theme-forge', 'plugin', 'MIT', null, null),
    ('test-pilot', 'agent', 'MIT', 'Test Pilot', null),
    ('docs-finder-mcp', 'mcp_server', 'MIT', 'D. Ejemplo', null),
    ('issues-mcp', 'mcp_server', 'Apache-2.0', null, null),
    ('cache-action', 'github_action', 'MIT', 'Ejemplo Actions', null),
    ('release-notes-action', 'github_action', 'MIT', 'Ejemplo Actions', null),
    ('color-picker-x', 'other', 'Freeware', null, null)
  ) as v(name, kind, license, maintainer, notes);
  get diagnostics n = row_count; if n <> 25 then raise exception 'tools: % rows', n; end if;

  -- proj: m = HER-1, d = HER-2. The decision, when there is one, is taken the day after.
  insert into public.tool_evaluations (
    project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
    recommendation, decision, decided_on, conditions, notes
  )
  select case v.proj when 'm' then p_main else p_design end, t.id, w.id, v.question, v.status,
         v.revision, v.evaluated_on::date, v.rec, v.decision,
         case when v.decision is not null then v.evaluated_on::date + 1 end, v.conditions, v.notes
  from (values
    ('m', 'lintwise', 'tienda-web', '¿Sirve como linter de tienda-web?', 'completed', '1.0.0', '2026-06-18', 'reject', 'reject', null, null),
    ('m', 'lintwise', 'tienda-web', '¿Ha mejorado en la versión 2?', 'completed', '2.0.0', '2026-08-05', 'partial', 'partial', 'Solo las reglas de formato.', null),
    ('m', 'lintwise', 'tienda-web', '¿Puede sustituir ya al linter actual?', 'completed', '3.0.0', '2026-10-12', 'adopt_with_conditions', 'adopt_with_conditions', 'Con la versión fija y sin plugins de terceros.', null),
    ('m', 'lintwise', 'tienda-web', '¿Se mantiene en la 3.1?', 'completed', '3.1.0', '2026-11-20', 'adopt', 'adopt', null, null),
    ('m', 'lintwise', null, '¿Sirve en el resto de repos?', 'completed', '3.1.0', '2026-11-22', 'adopt_with_conditions', null, 'Solo en repos con TypeScript.', null),
    ('m', 'chartlet', 'tienda-web', '¿Cubre las gráficas de la tienda?', 'completed', '0.9.0', '2026-07-10', 'partial', 'partial', 'Solo las de barras.', null),
    ('m', 'chartlet', 'tienda-web', '¿Cubre ya las de líneas?', 'completed', '1.0.0', '2026-09-02', 'adopt', 'adopt', null, null),
    ('d', 'chartlet', 'tienda-web', '¿Sigue el sistema visual sin estilos propios?', 'completed', '1.2.0', '2026-12-01', 'adopt_with_conditions', null, 'Con los colores del tema, no los suyos.', null),
    ('m', 'tablecraft', 'tienda-web', '¿Sirve para las tablas largas?', 'completed', '4.2.0', '2026-07-22', 'adopt', 'adopt', null, null),
    ('m', 'tablecraft', 'tienda-web', '¿Se puede subir a la 5.0?', 'completed', '5.0.0', '2026-11-03', 'reject', 'reject', null, 'La 5.0 quita la cabecera fija; se dejó de usar.'),
    ('m', 'datebox', 'scripts-datos', '¿Sustituye al cálculo de fechas a mano?', 'completed', '2.3.1', '2026-08-14', 'adopt', 'adopt', null, null),
    ('m', 'formkit-lite', 'tienda-web', '¿Simplifica los formularios?', 'completed', '0.4.0', '2026-09-18', 'adopt_with_conditions', 'adopt_with_conditions', 'Sin su validación en el cliente.', null),
    ('d', 'iconset-plus', 'tienda-web', '¿Tiene los iconos que faltan?', 'completed', '7.1.0', '2026-10-02', 'adopt', 'adopt', null, null),
    ('m', 'gesture-kit', 'app-movil', '¿Sirve para los gestos de la app?', 'completed', '2.2.0', '2026-10-30', 'adopt', 'adopt', null, null),
    ('m', 'shipit-cli', null, '¿Sirve para desplegar desde la terminal?', 'completed', '0.2.0', '2026-06-25', 'reject', 'reject', null, null),
    ('m', 'dbdiff', 'scripts-datos', '¿Detecta los cambios de esquema olvidados?', 'planned', null, null, null, null, null, null),
    ('m', 'snapshotter', 'tienda-web', '¿Sirve para comparar capturas?', 'completed', '1.4.0', '2026-10-20', 'partial', null, 'Solo en escritorio.', null),
    ('m', 'snapshotter', 'tienda-web', '¿Corrige la 2.0 los falsos positivos?', 'planned', null, null, null, null, null, null),
    ('m', 'notepad-sync', null, '¿Sirve para las notas de trabajo?', 'completed', '12.0', '2026-07-01', 'adopt', 'adopt', null, null),
    ('m', 'notepad-sync', null, '¿Conviene seguir con la 13?', 'completed', '13.0', '2026-11-28', 'reject', null, null, 'La 13 pide una cuenta en la nube.'),
    ('d', 'pixelmeter', null, '¿Sirve para medir espaciados en capturas?', 'completed', '3.2', '2026-11-15', 'partial', 'partial', 'Solo para revisar, no en la CI.', null),
    ('m', 'mailrelay', 'tienda-web', '¿Sirve para los correos de la tienda?', 'cancelled', null, null, null, null, null, 'Se canceló: cambió el precio antes de empezar.'),
    ('m', 'mailrelay', 'tienda-web', '¿Sirve con el plan nuevo?', 'completed', 'plan 2026-09', '2026-09-30', 'adopt_with_conditions', 'adopt_with_conditions', 'Con un límite de gasto mensual.', null),
    ('m', 'uptime-ping', null, '¿Avisa a tiempo de las caídas?', 'cancelled', null, null, null, null, null, 'Se canceló: el servicio cerró.'),
    ('m', 'review-buddy', null, '¿Ayuda a revisar cambios?', 'completed', 'a1b2c3d', '2026-08-28', 'adopt', 'adopt', null, null),
    ('m', 'review-buddy', 'tienda-web', '¿Revisa bien los componentes de la tienda?', 'completed', 'e4f5a6b', '2026-12-05', 'partial', null, 'Solo como segunda opinión.', null),
    ('m', 'copy-editor', null, '¿Mejora los textos de la interfaz?', 'completed', '9f8e7d6', '2026-10-08', 'reject', 'reject', null, null),
    ('m', 'a11y-scout', 'tienda-web', '¿Encuentra fallos de accesibilidad?', 'completed', '0.1.0', '2026-06-30', 'partial', 'partial', 'Solo contraste y etiquetas.', null),
    ('m', 'a11y-scout', 'tienda-web', '¿Sirve en la CI?', 'completed', '0.5.0', '2026-09-12', 'adopt_with_conditions', 'adopt_with_conditions', 'En la CI, sin bloquear el despliegue.', null),
    ('d', 'a11y-scout', 'tienda-web', '¿Revisa también el modo oscuro?', 'completed', '0.8.0', '2026-12-03', 'adopt', null, null, null),
    ('d', 'layout-lab', 'tienda-web', '¿Propone mejores distribuciones de página?', 'completed', 'c0ffee1', '2026-12-07', 'adopt_with_conditions', 'adopt_with_conditions', 'Solo como propuesta; no escribe código.', null),
    ('d', 'theme-forge', null, '¿Genera el tema a partir del sistema visual?', 'completed', '2.0.0', '2026-11-25', 'partial', null, 'Solo para la paleta.', null),
    ('m', 'test-pilot', 'tienda-web', '¿Escribe pruebas de punta a punta útiles?', 'planned', null, null, null, null, null, null),
    ('m', 'docs-finder-mcp', null, '¿Ahorra tiempo al buscar documentación?', 'completed', '0.3.0', '2026-08-02', 'adopt_with_conditions', 'adopt_with_conditions', 'Solo con documentación pública.', null),
    ('m', 'docs-finder-mcp', null, '¿Mejora con la 0.6?', 'completed', '0.6.0', '2026-11-10', 'adopt', 'adopt', null, null),
    ('m', 'issues-mcp', null, '¿Sirve para gestionar incidencias?', 'completed', '1.0.1', '2026-10-27', 'reject', 'reject', null, null),
    ('m', 'cache-action', 'scripts-datos', '¿Acelera la CI de los scripts?', 'completed', 'v4', '2026-07-15', 'adopt', 'adopt', null, null),
    ('m', 'release-notes-action', 'tienda-web', '¿Escribe notas de versión aceptables?', 'completed', 'v2.1.0', '2026-12-08', 'adopt_with_conditions', null, 'Revisando cada nota antes de publicarla.', null),
    ('m', 'color-picker-x', null, '¿Sirve para elegir colores accesibles?', 'completed', '5.5', '2026-08-20', 'partial', 'partial', 'Solo para probar ideas.', 'Sin comprobaciones registradas.')
  ) as v(proj, tool, ws, question, status, revision, evaluated_on, rec, decision, conditions, notes)
  join public.tools t on t.name = v.tool
  left join public.workspaces w on w.name = v.ws;
  get diagnostics n = row_count; if n <> 39 then raise exception 'evaluations: % rows', n; end if;

  -- A long text, to see how the detail wraps it.
  update public.tool_evaluations e
  set limitations = 'Solo se probó en tienda-web, con las reglas por defecto y sin los plugins de terceros que usa el equipo. No se midió el tiempo en la CI ni se comparó con el linter anterior en archivos de más de mil líneas, donde la versión 2 se volvía lenta. Tampoco se probó en Windows.'
  from public.tools t, public.workspaces w
  where t.id = e.tool_id and w.id = e.workspace_id
    and t.name = 'lintwise' and e.revision = '3.1.0' and w.name = 'tienda-web';
  get diagnostics n = row_count; if n <> 1 then raise exception 'limitations: % rows', n; end if;

  -- Each re-evaluation compares with the previous completed one of the same tool and scope.
  update public.tool_evaluations e
  set baseline_evaluation_id = (
    select p.id from public.tool_evaluations p
    where p.tool_id = e.tool_id and p.workspace_id is not distinct from e.workspace_id
      and p.status = 'completed' and p.evaluated_on < e.evaluated_on
    order by p.evaluated_on desc limit 1)
  where e.status = 'completed'
    and exists (
      select 1 from public.tool_evaluations p
      where p.tool_id = e.tool_id and p.workspace_id is not distinct from e.workspace_id
        and p.status = 'completed' and p.evaluated_on < e.evaluated_on);
  get diagnostics n = row_count; if n <> 10 then raise exception 'baselines: % rows', n; end if;

  -- Checks for every completed evaluation but color-picker-x: license and security always, the rest
  -- by a fixed hash, so coverage and results vary but repeat on every load. A rejection blocks on security.
  insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
  select x.id, x.criterion,
         case
           when x.recommendation = 'reject' and x.criterion = 'security' then 'blocking'
           when x.h % 6 = 0 then null
           when x.h % 6 in (1, 2) then 'unfavorable'
           else 'favorable'
         end,
         case when x.criterion = 'license' then 'read' when x.h % 2 = 0 then 'inferred' else 'claimed' end,
         format('Dato de prueba sobre %s de %s %s.',
                case x.criterion
                  when 'license' then 'la licencia' when 'maintenance' then 'el mantenimiento'
                  when 'footprint' then 'la huella' when 'security' then 'la seguridad'
                  when 'privacy' then 'la privacidad' when 'cost' then 'el coste'
                  when 'overlap' then 'el solapamiento' else 'el encaje'
                end, x.name, x.revision),
         case when x.criterion = 'license' then 'LICENSE (ejemplo)' end
  from (
    select e.id, e.recommendation, e.revision, t.name, c.criterion,
           hashtext(t.name || e.revision || coalesce(w.name, 'global') || c.criterion::text) & 2147483647 as h
    from public.tool_evaluations e
    join public.tools t on t.id = e.tool_id
    left join public.workspaces w on w.id = e.workspace_id
    cross join unnest(enum_range(null::public.tool_criterion)) as c(criterion)
    where e.status = 'completed' and t.name <> 'color-picker-x'
  ) as x
  where x.criterion in ('license', 'security') or x.h % 5 <> 0;

  insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, related_tool_id)
  select e.id, 'overlap', 'unfavorable', 'inferred',
         'Dato de prueba: se solapa con chartlet en las tablas con gráficas.',
         (select id from public.tools where name = 'chartlet')
  from public.tool_evaluations e join public.tools t on t.id = e.tool_id
  where t.name = 'tablecraft' and e.revision = '5.0.0';
  get diagnostics n = row_count; if n <> 1 then raise exception 'overlap check: % rows', n; end if;

  -- rev: the evaluation the adoption came from, in the same scope.
  insert into public.tool_adoptions (tool_id, workspace_id, extent, version, adopted_on, removed_on, evaluation_id, notes)
  select t.id, w.id, v.extent, v.version, v.adopted_on::date, v.removed_on::date,
         (select e.id from public.tool_evaluations e
          where e.tool_id = t.id and e.revision = v.rev and e.workspace_id is not distinct from w.id),
         v.notes
  from (values
    ('lintwise', 'tienda-web', 'full', '3.1.0', '2026-11-21', null, '3.1.0', null),
    ('lintwise', 'app-movil', 'partial', '3.0.2', '2026-10-15', null, null, 'Solo las reglas de formato, sin evaluarla en este repo.'),
    ('chartlet', 'tienda-web', 'full', '1.0.0', '2026-09-03', null, '1.0.0', null),
    ('tablecraft', 'tienda-web', 'full', '4.2.0', '2026-07-23', '2026-11-05', '4.2.0', 'Se quitó al rechazar la 5.0.'),
    ('datebox', 'scripts-datos', 'full', '2.3.1', '2026-08-15', null, '2.3.1', null),
    ('formkit-lite', 'tienda-web', 'full', null, null, null, null, 'Versión y fecha sin anotar.'),
    ('gesture-kit', 'app-movil', 'full', '2.2.0', '2026-10-31', null, '2.2.0', null),
    ('notepad-sync', null, 'full', '12.0', '2026-07-02', null, '12.0', null),
    ('review-buddy', null, 'full', 'a1b2c3d', '2026-08-29', null, 'a1b2c3d', null),
    ('a11y-scout', 'tienda-web', 'partial', '0.5.0', '2026-09-13', null, '0.5.0', 'Solo en la CI.'),
    ('docs-finder-mcp', null, 'full', '0.6.0', '2026-11-11', null, '0.6.0', null),
    ('cache-action', 'scripts-datos', 'full', 'v4', '2026-07-16', null, 'v4', null)
  ) as v(tool, ws, extent, version, adopted_on, removed_on, rev, notes)
  join public.tools t on t.name = v.tool
  left join public.workspaces w on w.name = v.ws;
  get diagnostics n = row_count; if n <> 12 then raise exception 'adoptions: % rows', n; end if;

  insert into public.hypotheses (project_id, statement, rationale, status) values
    (p_main, 'Dato de prueba: una sola biblioteca de tablas basta para todas las pantallas.',
     'Las tablas de la tienda comparten el mismo marco.', 'testing'),
    (p_main, 'Dato de prueba: un servidor MCP de documentación reduce las búsquedas a mano.', null, 'pending');
  get diagnostics n = row_count; if n <> 2 then raise exception 'hypotheses: % rows', n; end if;

  -- Without tool: a loose finding, as the 4 of the real HER-1 (decision D2 of the plan).
  insert into public.findings (project_id, statement, evidence_level, tool_evaluation_id, hypothesis_id)
  select case v.proj when 'm' then p_main else p_design end, v.statement, v.level,
         (select e.id from public.tool_evaluations e join public.tools t on t.id = e.tool_id
          where t.name = v.tool and e.revision = v.rev
            and e.workspace_id is not distinct from (select id from public.workspaces where name = v.ws)),
         (select id from public.hypotheses where statement like v.hyp)
  from (values
    ('m', 'lintwise', '1.0.0', 'tienda-web', 'Dato de prueba: la 1.0 marcó 140 falsos positivos en 30 archivos.', 'confirmed', null),
    ('m', 'lintwise', '3.1.0', 'tienda-web', 'Dato de prueba: la 3.1 no dio falsos positivos en los mismos 30 archivos.', 'confirmed', null),
    ('m', 'lintwise', '3.1.0', 'tienda-web', 'Dato de prueba: la 3.1 tarda la mitad que el linter anterior.', 'preliminary', null),
    ('m', 'chartlet', '1.0.0', 'tienda-web', 'Dato de prueba: la 1.0 dibuja las 6 gráficas de la tienda.', 'confirmed', null),
    ('m', 'tablecraft', '5.0.0', 'tienda-web', 'Dato de prueba: la 5.0 quita la cabecera fija que usan 4 pantallas.', 'confirmed', null),
    ('m', 'notepad-sync', '13.0', null, 'Dato de prueba: la 13 no abre sin iniciar sesión.', 'preliminary', null),
    ('m', 'review-buddy', 'e4f5a6b', 'tienda-web', 'Dato de prueba: repite avisos que ya da el linter.', 'anecdotal', null),
    ('d', 'a11y-scout', '0.8.0', 'tienda-web', 'Dato de prueba: en modo oscuro encontró 3 contrastes bajos.', 'preliminary', null),
    ('m', null, null, null, 'Dato de prueba: las tablas de la tienda caben en una sola biblioteca.', 'preliminary', '%una sola biblioteca de tablas%'),
    ('m', null, null, null, 'Dato de prueba: las acciones de GitHub fijadas por versión no fallaron en 3 meses.', 'confirmed', null),
    ('m', null, null, null, 'Dato de prueba: nadie del equipo usó las skills de textos.', 'anecdotal', null)
  ) as v(proj, tool, rev, ws, statement, level, hyp);
  get diagnostics n = row_count; if n <> 11 then raise exception 'findings: % rows', n; end if;

  -- Final check (RLS limits every count to this account).
  if (select count(*) from public.tool_evaluations where project_id = p_main) <> 33
     or (select count(*) from public.tool_evaluations where project_id = p_design) <> 6
     or exists (select 1 from public.tool_evaluations where project_id = p_empty) then
    raise exception 'evaluations per project do not match';
  end if;
  if exists (select 1 from public.v_tool_evaluation_summary where recommendation = 'reject' and blocking = 0) then
    raise exception 'a rejection without a blocking check';
  end if;
  if (select checks from public.v_tool_evaluation_summary where tool_name = 'color-picker-x') <> 0 then
    raise exception 'color-picker-x should have no checks';
  end if;
  if (select count(*) from public.v_tool_inventory) <> 11 then
    raise exception 'active adoptions do not match';
  end if;
  if (select count(*) from public.findings where tool_evaluation_id is null) <> 3
     or (select count(*) from public.findings where hypothesis_id is not null) <> 1 then
    raise exception 'findings do not match';
  end if;
end;
