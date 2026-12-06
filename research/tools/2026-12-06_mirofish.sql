-- Evaluation of 666ghj/MiroFish (global scope, 2026-12-06), in project HER-1.
-- Not adopted, so no adoption is recorded.
-- Run with research/run-as-owner.mjs (see its header). owner_id comes from auth.uid().
-- Each statement checks how many rows it wrote; any mismatch aborts all.

insert into public.tools (name, kind, repo_url, license, maintainer, notes) values (
  '666ghj/MiroFish', 'app', 'https://github.com/666ghj/MiroFish', 'AGPL-3.0', '666ghj',
  'Aplicación (Flask y Vue) que, a partir de documentos subidos, crea con un LLM miles de agentes con personalidad y memoria, simula una red social y escribe un «informe de predicción». Usa un LLM con API de OpenAI (Alibaba DashScope por defecto), Zep Cloud y camel-oasis.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'tool: % rows', n; end if;

insert into public.tool_evaluations (
  project_id, tool_id, workspace_id, question, status, revision, evaluated_on,
  recommendation, conditions, limitations, decision, decided_on, notes
) values (
  (select id from public.research_projects where key = 'HER-1' and module = 'tools'),
  (select id from public.tools where name = '666ghj/MiroFish'),
  null,
  '¿Aporta algo a research_lab o a otro proyecto?',
  'completed', '7657031ac01184afe2cb220f5ee3545573b5e843', '2026-12-06',
  'reject',
  'Si algún día se prueba por curiosidad: solo en un contenedor ligado a 127.0.0.1, con claves de API desechables y documentos que no importe enviar a Alibaba y a Zep.',
  'Solo se leyó: no se ejecutó nada. No se revisó el motor de simulación (camel-oasis) ni el frontend, ni la imagen de Docker publicada.',
  'reject', '2026-12-06',
  'Confirmado por el usuario: no adoptar; registrar la evaluación. El usuario ya sabía que no podía usarlo.'
);
get diagnostics n = row_count; if n <> 1 then raise exception 'evaluation: % rows', n; end if;

insert into public.tool_checks (evaluation_id, criterion, result, basis, statement, evidence)
select
  (select id from public.tool_evaluations
   where tool_id = (select id from public.tools where name = '666ghj/MiroFish')
     and revision = '7657031ac01184afe2cb220f5ee3545573b5e843'),
  v.criterion::public.tool_criterion, v.result, v.basis, v.statement, v.evidence
from (values
  ('license', 'unfavorable', 'read',
   'AGPL-3.0: sirve para usarlo en privado, pero si se integra en una app que otros usan por la red, hay que publicar el código de esa app.',
   'LICENSE; package.json'),
  ('maintenance', 'unfavorable', 'read',
   '322 commits desde el 26/11/2025, la mitad en diciembre de 2025. El último arreglo de código es del 23/07/2026; después, solo el historial de estrellas y el README, y ningún commit en los últimos 30 días. 234 son del autor.',
   'git log --format=%ad --date=format:%Y-%m | sort | uniq -c; git shortlog -sn HEAD'),
  ('footprint', 'unfavorable', 'read',
   'Python 3.11–3.12 con uv, Node 18, camel-ai y camel-oasis, PyMuPDF y un frontend en Vue. La imagen de Docker va con la etiqueta latest, sin versión fija.',
   'backend/pyproject.toml; package.json; docker-compose.yml'),
  ('security', 'unfavorable', 'read',
   'La API no pide inicio de sesión (el único before_request solo registra la petición), acepta peticiones de cualquier web (CORS *) y escucha en 0.0.0.0 por defecto: cualquier página o equipo de la red podría leer las simulaciones y gastar las claves de API. Los archivos subidos se guardan con un nombre aleatorio.',
   'backend/app/__init__.py:43, :52; backend/run.py:40; backend/app/models/project.py:274'),
  ('privacy', 'unfavorable', 'read',
   'Todo lo que se sube va al proveedor del LLM (Alibaba DashScope por defecto) y a Zep Cloud, que guarda el grafo de entidades extraídas.',
   '.env.example; backend/pyproject.toml (zep-cloud)'),
  ('cost', 'unfavorable', 'read',
   'Necesita una API de LLM de pago, y el README avisa de un consumo alto (probar con menos de 40 rondas). Zep tiene una cuota mensual gratis.',
   'README.md (Quick Start); .env.example'),
  ('overlap', 'favorable', 'observed',
   'Ninguna de las 30 herramientas del inventario simula nada.',
   'public.tools, 06/12/2026'),
  ('fit', 'unfavorable', 'read',
   'Su resultado no es evidencia: son agentes de un LLM imaginando reacciones, y ni el README, ni el backend, ni el frontend comprueban si sus predicciones aciertan (sus pruebas cubren Zep, el JSON y el cliente del LLM). Research Lab separa lo confirmado de las hipótesis y no inventa datos experimentales: como mucho sería una hipótesis que probar. Y es integración con IA, que el plan deja para la fase 5.',
   'grep -rli ''backtest|calibrat|accuracy|ground truth|brier'' backend frontend/src README.md (sin resultados); backend/tests/; CLAUDE.md («Reglas de datos», «Alcance actual»)')
) as v(criterion, result, basis, statement, evidence);
get diagnostics n = row_count; if n <> 8 then raise exception 'checks: % rows', n; end if;

-- Final check
if (select array[checks, favorable, unfavorable, blocking, undetermined, criteria_without_check]::int[]
    from public.v_tool_evaluation_summary
    where tool_name = '666ghj/MiroFish') is distinct from array[8, 1, 7, 0, 0, 0] then
  raise exception 'summary does not match';
end if;
