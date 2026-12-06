"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/shared/ui/button";
import { createClient } from "@/shared/supabase/browser";
import { DeleteIcon } from "@/shared/ui/icons";
import { Cell, Row, RowTitle, Table } from "@/shared/ui/table";
import { authMessage } from "./messages";

type Passkey = {
  id: string;
  friendly_name?: string;
  created_at: string;
  last_used_at?: string;
};

const when = (iso?: string) =>
  iso ? new Date(iso).toLocaleString("es-DO") : "nunca";

// Passkey ceremonies need navigator.credentials, so this talks to Supabase Auth from the browser.
export function Passkeys() {
  const [passkeys, setPasskeys] = useState<Passkey[]>();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  const run = useCallback(
    async (operation: () => Promise<{ error: { message: string } | null }>) => {
      setPending(true);
      setError(undefined);
      const { error } = await operation();
      if (error) setError(authMessage(error));
      const list = await createClient().auth.passkey.list();
      if (list.error) setError(authMessage(list.error));
      else setPasskeys(list.data);
      setPending(false);
    },
    [],
  );

  useEffect(() => {
    void run(async () => ({ error: null }));
  }, [run]);

  return (
    <div className="space-y-3">
      {passkeys === undefined && !error && <p className="muted">Cargando…</p>}
      {passkeys?.length === 0 && (
        <p className="muted">Aún no tienes passkeys.</p>
      )}
      {passkeys && passkeys.length > 0 && (
        <Table
          head={
            <>
              <th>Nombre</th>
              <th>Creada</th>
              <th>Último uso</th>
              <th>
                <span className="sr-only">Acciones</span>
              </th>
            </>
          }
        >
          {/* Not a DeleteButton: it calls Supabase Auth from the browser, not a server action, so it asks here. */}
          {passkeys.map((p) => (
            <Row key={p.id}>
              <RowTitle>{p.friendly_name || "Passkey"}</RowTitle>
              <Cell label="Creada">{when(p.created_at)}</Cell>
              <Cell label="Último uso">{when(p.last_used_at)}</Cell>
              <Cell className="text-right">
                <Button
                  type="button"
                  variant="danger"
                  disabled={pending}
                  aria-label={`Borrar ${p.friendly_name || "passkey"} (creada ${when(p.created_at)})`}
                  onClick={() =>
                    window.confirm(
                      `¿Borrar la passkey ${p.friendly_name ? `«${p.friendly_name}» ` : ""}creada el ${when(p.created_at)}? Ya no podrás entrar con ella.`,
                    ) &&
                    run(() =>
                      createClient().auth.passkey.delete({ passkeyId: p.id }),
                    )
                  }
                >
                  <DeleteIcon />
                  Borrar
                </Button>
              </Cell>
            </Row>
          ))}
        </Table>
      )}
      <Button
        type="button"
        disabled={pending}
        onClick={() => run(() => createClient().auth.registerPasskey())}
      >
        Añadir passkey
      </Button>
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
