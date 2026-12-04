import { date, label } from "@/shared/format";
import { must, type Client } from "@/shared/supabase/server";
import { adoptionExtent, toolKind } from "./schema";

export async function InventorySection({ supabase }: { supabase: Client }) {
  const rows = must(await supabase.from("v_tool_inventory").select("*"));
  // Global first (no repository), then by repository and tool.
  const inventory = rows.toSorted(
    (a, b) =>
      Number(a.workspace_name !== null) - Number(b.workspace_name !== null) ||
      (a.workspace_name ?? "").localeCompare(b.workspace_name ?? "") ||
      a.tool_name.localeCompare(b.tool_name),
  );

  return (
    <section id="inventario" className="card">
      <h2>Inventario</h2>
      <p className="muted">Lo que usas hoy y dónde, en todos tus repositorios y de forma global. No es una copia de package.json.</p>
      {inventory.length === 0 ? (
        <p className="muted">Aún no hay herramientas en uso.</p>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Herramienta</th>
                <th>Tipo</th>
                <th>Ámbito</th>
                <th>Uso</th>
                <th>Versión</th>
                <th>Desde</th>
              </tr>
            </thead>
            <tbody>
              {inventory.map((a) => (
                <tr key={a.adoption_id}>
                  <td className="sm:whitespace-nowrap">{a.tool_name}</td>
                  <td data-label="Tipo">{label(toolKind, a.tool_kind)}</td>
                  <td data-label="Ámbito">{a.workspace_name ?? "Global"}</td>
                  <td data-label="Uso">{label(adoptionExtent, a.extent)}</td>
                  <td data-label="Versión">{a.version ? <code className="inline-block max-w-56 break-all font-mono text-xs">{a.version}</code> : "—"}</td>
                  <td data-label="Desde">{a.adopted_on ? <span className="font-mono text-xs tabular-nums">{date(a.adopted_on)}</span> : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
