import {
  deleteSupplier,
  mergeSuppliers,
  renameSupplier,
} from "@/core/products/actions";
import { loadSuppliers } from "@/core/products/data";
import { MergeSupplierButton } from "@/core/products/merge-supplier-button";
import { requireUser } from "@/shared/supabase/server";
import { Breadcrumb } from "@/shared/ui/breadcrumb";
import {
  ActionForm,
  DeleteButton,
  Field,
  Input,
  SubmitButton,
} from "@/shared/ui/form";
import { Link } from "@/shared/ui/link";
import { Cell, Row, RowTitle, Table } from "@/shared/ui/table";

export const metadata = { title: "Proveedores" };

export default async function SuppliersPage() {
  const supabase = await requireUser();
  const suppliers = await loadSuppliers(supabase);

  return (
    <>
      <Breadcrumb trail={[{ href: "/products", label: "Productos" }]}>
        Proveedores
      </Breadcrumb>
      <h1>Proveedores</h1>
      <p className="muted">
        Un proveedor se crea al escribir su nombre en un precio. Aquí se
        renombra, se borra si no tiene precios y, si está mal escrito, se une
        con el bueno: sus precios pasan al bueno. Los precios cuentan también
        los anulados.
      </p>
      {suppliers.length === 0 ? (
        <p className="muted">
          Aún no hay proveedores. Se crean al escribir un nombre al añadir un
          precio en un <Link href="/products">producto</Link>.
        </p>
      ) : (
        <Table
          head={
            <>
              <th>Proveedor</th>
              <th>Precios</th>
              <th>
                <span className="sr-only">Acciones</span>
              </th>
            </>
          }
        >
          {suppliers.map((s) => {
            const others = suppliers.filter((o) => o.id !== s.id);
            return (
              <Row key={s.id}>
                <RowTitle>
                  <ActionForm
                    action={renameSupplier.bind(null, s.id)}
                    className="flex flex-wrap items-start gap-2 [&>p]:w-full"
                  >
                    <Field
                      aria-label={`Nombre del proveedor ${s.name}`}
                      name="name"
                      className="min-w-48 flex-1"
                    >
                      <Input name="name" required defaultValue={s.name} />
                    </Field>
                    <SubmitButton variant="secondary">
                      Guardar<span className="sr-only"> {s.name}</span>
                    </SubmitButton>
                  </ActionForm>
                </RowTitle>
                <Cell label="Precios" className="tabular-nums">
                  {s.prices}
                </Cell>
                <Cell>
                  {s.prices === 0 ? (
                    <DeleteButton
                      action={deleteSupplier.bind(null, s.id)}
                      confirm={`¿Borrar el proveedor «${s.name}»?`}
                      consequence="Se borra solo el nombre: no tiene ningún precio."
                      target={`el proveedor ${s.name}`}
                    >
                      Borrar
                    </DeleteButton>
                  ) : others.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <MergeSupplierButton
                        action={mergeSuppliers.bind(null, s.id)}
                        name={s.name}
                        prices={s.prices}
                        others={others}
                      />
                      <span className="muted text-sm">
                        Tiene precios: no se borra, se une con otro.
                      </span>
                    </div>
                  ) : (
                    <span className="muted text-sm">
                      No hay otro proveedor con el que unirlo.
                    </span>
                  )}
                </Cell>
              </Row>
            );
          })}
        </Table>
      )}
    </>
  );
}
