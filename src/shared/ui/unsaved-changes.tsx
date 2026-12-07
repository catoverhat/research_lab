"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AlertDialogCancel, AlertDialogPanel } from "@/shared/ui/alert-dialog";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Button } from "@/shared/ui/button";

type Focus = () => HTMLElement | null;

type Guard = {
  /** A form says whether it holds changes that were not saved, and where «Seguir editando» returns the focus. */
  setDirty: (id: string, dirty: boolean, focus?: Focus) => void;
  isDirty: () => boolean;
  /** Asks before leaving: `leave` runs only if the person confirms. */
  ask: (leave: () => void) => void;
};

// Outside the provider (login) nothing is guarded.
const Unsaved = createContext<Guard>({
  setDirty: () => {},
  isDirty: () => false,
  ask: (leave) => leave(),
});

export const useUnsavedChanges = () => useContext(Unsaved);

/**
 * Knows which forms hold unsaved changes (they register through ActionForm's `warnUnsaved`, or
 * `setDirty` for what is not a text form, like the photos of a capture). Links from
 * `@/shared/ui/link` and sign-out ask here before leaving. Reloading or closing the tab is the
 * browser's own warning (`beforeunload`; its text cannot be changed).
 * Limits:
 * - The Back and Forward buttons and the phone's back gesture cannot be blocked: the App Router of
 *   this Next version has no API for it, and the installed guide does not document one.
 * - `next/form` submits and `redirect`s do not go through the guard.
 * - Files are not part of a form's snapshot (the capture registers its photos itself).
 */
export function UnsavedChangesProvider({ children }: { children: ReactNode }) {
  const dirty = useRef(new Map<string, Focus | undefined>());
  const stay = useRef<HTMLButtonElement>(null);
  // Where the focus goes back to if the person keeps editing (WCAG 2.4.3): the dirty form, not the link.
  const back = useRef<HTMLElement | null>(null);
  const [leave, setLeave] = useState<{ run: () => void } | null>(null);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty.current.size > 0) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const setDirty = useCallback(
    (id: string, isDirty: boolean, focus?: Focus) => {
      if (isDirty) dirty.current.set(id, focus);
      else dirty.current.delete(id);
    },
    [],
  );
  const guard = useMemo<Guard>(
    () => ({
      setDirty,
      isDirty: () => dirty.current.size > 0,
      ask: (run) => {
        back.current = [...dirty.current.values()][0]?.() ?? null;
        setLeave({ run });
      },
    }),
    [setDirty],
  );

  return (
    <Unsaved value={guard}>
      {children}
      <AlertDialog.Root
        open={leave !== null}
        onOpenChange={(open) => !open && setLeave(null)}
      >
        <AlertDialogPanel
          title="¿Salir sin guardar?"
          description="Lo que escribiste en este formulario no se ha guardado y se perderá."
          initialFocus={stay}
          finalFocus={() => (back.current?.isConnected ? back.current : true)}
        >
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <AlertDialogCancel ref={stay}>Seguir editando</AlertDialogCancel>
            <Button
              variant="danger"
              onClick={() => {
                dirty.current.clear();
                leave?.run();
                setLeave(null);
              }}
            >
              Salir sin guardar
            </Button>
          </div>
        </AlertDialogPanel>
      </AlertDialog.Root>
    </Unsaved>
  );
}
