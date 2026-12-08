"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import { useEffect, useRef, useState } from "react";
import type { FormState } from "@/shared/forms";
import { buttonVariants } from "@/shared/ui/button";
import { AlertDialogPanel } from "@/shared/ui/alert-dialog";
import {
  ActionForm,
  CancelButton,
  Field,
  Select,
  SubmitButton,
} from "@/shared/ui/form";
import { MergeIcon } from "@/shared/ui/icons";

/**
 * Merges a misspelled supplier into the right one: its prices move and it disappears, and it cannot
 * be undone. The anatomy of VoidPriceButton (asks first, "Cancelar" has the focus, `target` names the
 * supplier for screen readers) but it asks which supplier to keep.
 */
export function MergeSupplierButton({
  action,
  name,
  prices,
  others,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  /** The supplier that goes. */
  name: string;
  /** How many prices move. */
  prices: number;
  /** The suppliers it can be merged into. */
  others: { id: string; name: string; prices: number }[];
}) {
  const [open, setOpen] = useState(false);
  const [into, setInto] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  // The row leaves with this button once merged: the focus goes to <main>, worked out on opening.
  const landing = useRef<HTMLElement | null>(null);
  const merged = useRef(false);
  // True from sending until the server answers: the dialog does not close meanwhile.
  const working = useRef(false);

  useEffect(
    () => () => {
      const to = landing.current;
      if (merged.current && to) {
        merged.current = false;
        // In a timeout: the dialog gives the focus back as it unmounts and that must not win.
        setTimeout(() => to.isConnected && to.focus());
      }
    },
    [],
  );

  const goodName = others.find((o) => o.id === into)?.name;
  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next && working.current) return;
        if (next) {
          merged.current = false;
          setInto("");
          landing.current = trigger.current?.closest("main") ?? null;
        }
        setOpen(next);
      }}
    >
      <AlertDialog.Trigger
        ref={trigger}
        data-slot="button"
        className={buttonVariants({ variant: "secondary" })}
      >
        <MergeIcon />
        Unir con…
        <span className="sr-only"> {name}</span>
      </AlertDialog.Trigger>
      <AlertDialogPanel
        title={`¿Unir «${name}» con otro proveedor?`}
        description={`${prices === 1 ? "Su único precio pasará" : `Sus ${prices} precios (también los anulados) pasarán`} a ${goodName ? `«${goodName}»` : "el proveedor que elijas"} y «${name}» desaparecerá. No se puede deshacer.`}
        initialFocus={cancel}
        finalFocus={() => (merged.current ? landing.current : true)}
      >
        <ActionForm
          action={async (previous, formData) => {
            working.current = true;
            try {
              const state = await action(previous, formData);
              if (state?.ok) merged.current = true;
              return state;
            } finally {
              working.current = false;
            }
          }}
          className="mt-4 grid gap-4"
          onState={(state) => state?.ok && setOpen(false)}
        >
          <Field label="Proveedor que se queda" name="into">
            <Select
              name="into"
              required
              value={into}
              onChange={(e) => setInto(e.target.value)}
            >
              <option value="">Elige uno…</option>
              {others.map((o) => (
                <option key={o.id} value={o.id}>
                  {`${o.name} (${o.prices} ${o.prices === 1 ? "precio" : "precios"})`}
                </option>
              ))}
            </Select>
          </Field>
          <div className="flex flex-wrap justify-end gap-3">
            <CancelButton ref={cancel} />
            <SubmitButton variant="danger">
              <MergeIcon />
              Unir
            </SubmitButton>
          </div>
        </ActionForm>
      </AlertDialogPanel>
    </AlertDialog.Root>
  );
}
