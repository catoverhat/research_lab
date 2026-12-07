"use client";

import { Link } from "@/shared/ui/link";
import { Button, buttonVariants } from "@/shared/ui/button";

// error.message is never shown: from a Server Component it is only a digest, and it can leak details.
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="space-y-4">
      <title>Error</title>
      <h1>No se pudo cargar esta página</h1>
      <p className="text-on-surface-variant">
        Algo falló al preparar esta página. Puede ser un fallo pasajero:
        reintenta, o vuelve a Proyectos.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => retry()}>Reintentar</Button>
        <Link href="/" className={buttonVariants({ variant: "secondary" })}>
          Ir a Proyectos
        </Link>
      </div>
    </div>
  );
}
