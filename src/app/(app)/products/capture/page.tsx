import { CaptureForm } from "@/core/products/capture-form";
import { loadCaptureForm } from "@/core/products/data";
import { requireUser } from "@/shared/supabase/server";
import { Breadcrumb } from "@/shared/ui/breadcrumb";

export const metadata = { title: "Capturar producto" };

export default async function CapturePage() {
  const supabase = await requireUser();
  const { supplierNames, nextNumber } = await loadCaptureForm(supabase);
  return (
    <>
      <Breadcrumb trail={[{ href: "/products", label: "Productos" }]}>
        Capturar producto
      </Breadcrumb>
      <h1>Capturar producto</h1>
      <p className="muted">
        Guarda las fotos ahora; el producto se registra después.
      </p>
      <CaptureForm supplierNames={supplierNames} nextNumber={nextNumber} />
    </>
  );
}
