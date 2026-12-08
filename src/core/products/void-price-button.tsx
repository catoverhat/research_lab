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
  Input,
  SubmitButton,
} from "@/shared/ui/form";
import { VoidIcon } from "@/shared/ui/icons";

/**
 * Voids a price: it stays in the history as voided and stops counting, and it cannot be undone.
 * The anatomy of DeleteButton (asks first, "Cancelar" has the focus, `target` names the price for
 * screen readers) but nothing is deleted, and it asks for the reason.
 */
export function VoidPriceButton({
  action,
  target,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  /** The price it voids, read after the label ("el precio de RD$99.00 del 27/11/2026"). */
  target: string;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  // The row keeps its place but loses this button once voided: the focus goes to the heading of
  // its section (or <main>), worked out on opening while the trigger is in the page.
  const landing = useRef<HTMLElement | null>(null);
  const voided = useRef(false);
  // True from sending until the server answers: the dialog does not close meanwhile.
  const working = useRef(false);

  useEffect(
    () => () => {
      const to = landing.current;
      if (voided.current && to) {
        voided.current = false;
        // In a timeout: the dialog gives the focus back as it unmounts and that must not win.
        setTimeout(() => to.isConnected && to.focus());
      }
    },
    [],
  );

  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next && working.current) return;
        if (next) {
          voided.current = false;
          const from = trigger.current;
          const heading = from?.closest("section")?.querySelector("h2");
          landing.current =
            heading?.tabIndex === -1
              ? heading
              : (from?.closest("main") ?? null);
        }
        setOpen(next);
      }}
    >
      <AlertDialog.Trigger
        ref={trigger}
        data-slot="button"
        className={buttonVariants({ variant: "secondary" })}
      >
        <VoidIcon />
        Anular
        <span className="sr-only"> {target}</span>
      </AlertDialog.Trigger>
      <AlertDialogPanel
        title={`¿Anular ${target}?`}
        description="Seguirá en el historial como anulado, pero dejará de contar en el último precio, el coste y la gráfica. No se puede deshacer."
        initialFocus={cancel}
        finalFocus={() => (voided.current ? landing.current : true)}
      >
        <ActionForm
          action={async (previous, formData) => {
            working.current = true;
            try {
              const state = await action(previous, formData);
              if (state?.ok) voided.current = true;
              return state;
            } finally {
              working.current = false;
            }
          }}
          className="mt-4 grid gap-4"
          onState={(state) => state?.ok && setOpen(false)}
        >
          <Field
            label="Motivo"
            name="void_reason"
            hint="Se verá en el historial. Por ejemplo: error de dedo, eran 99."
          >
            <Input name="void_reason" required autoComplete="off" />
          </Field>
          <div className="flex flex-wrap justify-end gap-3">
            <CancelButton ref={cancel} />
            <SubmitButton variant="danger">
              <VoidIcon />
              Anular precio
            </SubmitButton>
          </div>
        </ActionForm>
      </AlertDialogPanel>
    </AlertDialog.Root>
  );
}
