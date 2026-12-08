"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import { useRef, useState } from "react";
import type { FormState } from "@/shared/forms";
import { date, money } from "@/shared/format";
import { AlertDialogCancel, AlertDialogPanel } from "@/shared/ui/alert-dialog";
import { Button } from "@/shared/ui/button";
import {
  ActionForm,
  Field,
  Input,
  Select,
  SubmitButton,
  Textarea,
} from "@/shared/ui/form";
import { priceJump } from "./price-check";

/**
 * The form that adds a price. Before sending one that is more than double or less than half the
 * last valid price of the product, it asks (a typo is likelier than a real jump): nothing is sent
 * until the person says «Guardar igual».
 */
export function PriceForm({
  action,
  last,
  today,
  defaultSupplier,
  supplierNames,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  /** The last valid price of the product, or null when it has none. */
  last: { price: number; observed_on: string | null } | null;
  today: string;
  defaultSupplier: string;
  supplierNames: string[];
}) {
  const [asking, setAsking] = useState<{
    price: number;
    jump: "double" | "half";
    answer: (send: boolean) => void;
  } | null>(null);
  const asked = useRef(false);
  const priceField = useRef<HTMLInputElement>(null);
  const review = useRef<HTMLButtonElement>(null);

  // Not async when there is nothing to ask: the form must send at once (see ActionForm).
  const check = (formData: FormData) => {
    const price = Number(formData.get("price"));
    const jump = priceJump(price, last?.price);
    if (!jump) return true;
    // A second click while the dialog is opening does not ask twice.
    if (asked.current) return false;
    asked.current = true;
    return new Promise<boolean>((answer) =>
      setAsking({ price, jump, answer }),
    ).then((send) => {
      asked.current = false;
      setAsking(null);
      // In a timeout: the dialog gives the focus back as it unmounts and that must not win.
      if (!send) setTimeout(() => priceField.current?.focus());
      return send;
    });
  };

  return (
    <>
      <ActionForm
        action={action}
        beforeSend={check}
        warnUnsaved
        className="form-grid"
        resetOnSuccess
      >
        <Field label="Precio (RD$)" name="price">
          <Input
            ref={priceField}
            name="price"
            type="number"
            step="0.01"
            min="0"
            required
          />
        </Field>
        <Field label="Fecha" name="observed_on">
          <Input name="observed_on" type="date" required defaultValue={today} />
        </Field>
        <Field label="Proveedor" name="supplier">
          <Input
            name="supplier"
            list="supplier-names"
            autoComplete="off"
            defaultValue={defaultSupplier}
          />
        </Field>
        <datalist id="supplier-names">
          {supplierNames.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        <Field label="Disponible" name="in_stock">
          <Select name="in_stock" defaultValue="">
            <option value="">No consta</option>
            <option value="true">Sí</option>
            <option value="false">No</option>
          </Select>
        </Field>

        <Field
          label="Notas"
          name="notes"
          wide
          hint="Por ejemplo: Precio especial RD$ 200 (habitual arriba)."
        >
          <Textarea name="notes" rows={2} />
        </Field>
        <div>
          <SubmitButton>Añadir precio</SubmitButton>
        </div>
      </ActionForm>
      <AlertDialog.Root
        open={asking !== null}
        onOpenChange={(next) => {
          if (!next) asking?.answer(false);
        }}
      >
        {asking && last && (
          <AlertDialogPanel
            title={`¿Guardar ${money(asking.price)}?`}
            description={`Es ${asking.jump === "double" ? "más del doble" : "menos de la mitad"} del último precio válido (${money(last.price)}${last.observed_on ? `, del ${date(last.observed_on)}` : ""}). Si lo tecleaste mal, revísalo; si es correcto, guárdalo igual.`}
            initialFocus={review}
          >
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <AlertDialogCancel ref={review}>
                Revisar el precio
              </AlertDialogCancel>
              <Button type="button" onClick={() => asking.answer(true)}>
                Guardar igual
              </Button>
            </div>
          </AlertDialogPanel>
        )}
      </AlertDialog.Root>
    </>
  );
}
