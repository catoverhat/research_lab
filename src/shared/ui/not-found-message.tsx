import { Link } from "@/shared/ui/link";
import { buttonVariants } from "@/shared/ui/button";

/** The «not found» content, for the 404 inside the app and for unknown URLs outside it. */
export function NotFoundMessage() {
  return (
    <div className="space-y-4">
      <h1>Esto no existe o ya no está</h1>
      <p className="text-on-surface-variant">
        Puede que el enlace esté mal copiado o que lo que buscas se haya
        borrado.
      </p>
      <div className="flex flex-wrap gap-2">
        <Link href="/" className={buttonVariants()}>
          Ir a Proyectos
        </Link>
        <Link
          href="/products"
          className={buttonVariants({ variant: "secondary" })}
        >
          Ir a Productos
        </Link>
      </div>
    </div>
  );
}
