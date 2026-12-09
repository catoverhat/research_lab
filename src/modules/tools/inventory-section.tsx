import { date, label } from "@/shared/format";
import { must, type Client } from "@/shared/supabase/server";
import { Cell, Row, RowTitle, Table } from "@/shared/ui/table";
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
    <section id="inventario" className="card scroll-mt-4">
      <h2>Inventario</h2>
      <p className="muted">
        Lo que usas hoy y dónde, en todos tus repositorios y de forma global. No
        es una copia de package.json.
      </p>
      {inventory.length === 0 ? (
        <p className="muted">
          Aún no hay herramientas en uso. Se registran junto con su evaluación.
        </p>
      ) : (
        // Folded: it is not about this project but about every repository, so it stays out of the way.
        <details>
          <summary>Ver las {inventory.length} en uso</summary>
          <Table
            head={
              <>
                <th>Herramienta</th>
                <th>Tipo</th>
                <th>Ámbito</th>
                <th>Uso</th>
                <th>Versión</th>
                <th>Desde</th>
              </>
            }
          >
            {inventory.map((a) => (
              <Row key={a.adoption_id}>
                <RowTitle className="sm:whitespace-nowrap">
                  {a.tool_name}
                </RowTitle>
                <Cell label="Tipo">{label(toolKind, a.tool_kind)}</Cell>
                <Cell label="Ámbito">{a.workspace_name ?? "Global"}</Cell>
                <Cell label="Uso">{label(adoptionExtent, a.extent)}</Cell>
                <Cell label="Versión">
                  {a.version ? (
                    <code className="block max-w-56 break-all font-mono text-xs">
                      {a.version}
                    </code>
                  ) : (
                    "—"
                  )}
                </Cell>
                <Cell label="Desde">
                  {a.adopted_on ? (
                    <span className="font-mono text-xs tabular-nums">
                      {date(a.adopted_on)}
                    </span>
                  ) : (
                    "—"
                  )}
                </Cell>
              </Row>
            ))}
          </Table>
        </details>
      )}
    </section>
  );
}
