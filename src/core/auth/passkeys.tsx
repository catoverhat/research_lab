"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/shared/supabase/browser";
import { DeleteIcon } from "@/shared/ui/icons";
import { authMessage } from "./messages";

type Passkey = { id: string; friendly_name?: string; created_at: string; last_used_at?: string };

const when = (iso?: string) => (iso ? new Date(iso).toLocaleString("es-DO") : "nunca");

// Passkey ceremonies need navigator.credentials, so this talks to Supabase Auth from the browser.
export function Passkeys() {
  const [passkeys, setPasskeys] = useState<Passkey[]>();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  const run = useCallback(async (operation: () => Promise<{ error: { message: string } | null }>) => {
    setPending(true);
    setError(undefined);
    const { error } = await operation();
    if (error) setError(authMessage(error));
    const list = await createClient().auth.passkey.list();
    if (list.error) setError(authMessage(list.error));
    else setPasskeys(list.data);
    setPending(false);
  }, []);

  useEffect(() => {
    run(async () => ({ error: null }));
  }, [run]);

  return (
    <div className="space-y-3">
      {passkeys === undefined && !error && <p className="muted">Cargando…</p>}
      {passkeys?.length === 0 && <p className="muted">Aún no tienes passkeys.</p>}
      {passkeys && passkeys.length > 0 && (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Creada</th>
                <th>Último uso</th>
                <th>
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {/* Not a DeleteButton: it calls Supabase Auth from the browser, not a server action, so it asks here. */}
              {passkeys.map((p) => (
                <tr key={p.id}>
                  <td>{p.friendly_name || "Passkey"}</td>
                  <td data-label="Creada">{when(p.created_at)}</td>
                  <td data-label="Último uso">{when(p.last_used_at)}</td>
                  <td className="text-right">
                    <button
                      className="btn btn-danger"
                      disabled={pending}
                      aria-label={`Borrar ${p.friendly_name || "passkey"} (creada ${when(p.created_at)})`}
                      onClick={() =>
                        window.confirm(
                          `¿Borrar la passkey ${p.friendly_name ? `«${p.friendly_name}» ` : ""}creada el ${when(p.created_at)}? Ya no podrás entrar con ella.`,
                        ) &&
                        run(() => createClient().auth.passkey.delete({ passkeyId: p.id }))
                      }
                    >
                      <DeleteIcon />
                      Borrar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <button className="btn" disabled={pending} onClick={() => run(() => createClient().auth.registerPasskey())}>
        Añadir passkey
      </button>
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
