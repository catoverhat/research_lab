"use client";

import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { type Button, buttonVariants } from "@/shared/ui/button";
import { cn } from "@/shared/ui/cn";
import {
  type ComponentProps,
  createContext,
  startTransition,
  useActionState,
  useContext,
  useEffect,
  useId,
  useRef,
  type ReactNode,
} from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/shared/forms";
import { DeleteIcon } from "./icons";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

const FieldErrors = createContext<
  Record<string, string[] | undefined> | undefined
>(undefined);

export function ActionForm({
  action,
  children,
  className,
  confirm,
  resetOnSuccess,
  onState,
}: {
  action: Action;
  children: ReactNode;
  className?: string;
  /** Asks before submitting (deletes). */
  confirm?: string;
  resetOnSuccess?: boolean;
  onState?: (state: FormState) => void;
}) {
  const [state, formAction] = useActionState(action, undefined);
  const ref = useRef<HTMLFormElement>(null);

  // Only when a new result arrives: re-running on other changes would steal the focus while typing.
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
    // After a rejected submit, take the keyboard and screen reader to the first field to fix.
    if (state?.fieldErrors)
      ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state, resetOnSuccess]);

  useEffect(() => {
    if (state) onState?.(state);
  }, [state, onState]);

  return (
    <form
      ref={ref}
      action={formAction}
      className={className}
      // Submitting through a transition keeps what was typed when the server rejects it
      // (React resets uncontrolled fields after a plain form action).
      onSubmit={(event) => {
        event.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const formData = new FormData(event.currentTarget);
        startTransition(() => formAction(formData));
      }}
    >
      <FieldErrors value={state?.fieldErrors}>{children}</FieldErrors>
      {state?.error && (
        <p role="alert" className="text-sm text-error sm:col-span-full">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="text-sm text-success sm:col-span-full">
          Guardado.
        </p>
      )}
    </form>
  );
}

/**
 * How a field is named: by its visible label or, when the design shows none, by an aria-label
 * (a placeholder is not a name). One of the two, never both (decided by the user, 2026-12-05).
 */
export type FieldName =
  | { label: string; "aria-label"?: never }
  | { label?: never; "aria-label": string };

// What a control takes from its Field. Context, not cloneElement: a control that a server component
// passes in can reach the Field still unresolved, and a clone would then miss it (no id on the server).
const FieldControl = createContext<
  | {
      id: string;
      describedBy?: string;
      invalid?: true;
      ariaLabel?: string;
    }
  | undefined
>(undefined);

export function Field({
  label,
  "aria-label": ariaLabel,
  name,
  hint,
  wide,
  children,
}: FieldName & {
  name: string;
  hint?: ReactNode;
  /** Spans the whole form grid (textareas). */
  wide?: boolean;
  /** One control: Input, Select or Textarea (below), which takes its id, description and errors from here. */
  children: ReactNode;
}) {
  const errors = useContext(FieldErrors)?.[name];
  const id = useId();
  // The label names the control; hint and error describe it (outside the label, so they are read once).
  const describedBy =
    [hint && `${id}-hint`, errors && `${id}-error`].filter(Boolean).join(" ") ||
    undefined;
  return (
    <div className={wide ? "field sm:col-span-full" : "field"}>
      {label && (
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
      )}
      <FieldControl
        value={{
          id,
          describedBy,
          invalid: errors ? true : undefined,
          ariaLabel,
        }}
      >
        {children}
      </FieldControl>
      {hint && (
        <small id={`${id}-hint`} className="muted">
          {hint}
        </small>
      )}
      {errors && (
        <small id={`${id}-error`} className="text-error">
          {errors.join(" ")}
        </small>
      )}
    </div>
  );
}

/** A control's own props plus what its Field gives it; outside a Field, its own props only. */
function useFieldProps<
  P extends { "aria-describedby"?: string; "aria-label"?: string },
>(props: P) {
  const field = useContext(FieldControl);
  if (!field) return props;
  return {
    ...props,
    // The Field's id wins over the control's own: its label points to it.
    id: field.id,
    "aria-describedby":
      [props["aria-describedby"], field.describedBy]
        .filter(Boolean)
        .join(" ") || undefined,
    "aria-invalid": field.invalid,
    "aria-label": props["aria-label"] ?? field.ariaLabel,
  };
}

/** The controls a Field holds. */
export function Input(props: ComponentProps<"input">) {
  return <input {...useFieldProps(props)} />;
}
export function Select(props: ComponentProps<"select">) {
  return <select {...useFieldProps(props)} />;
}
export function Textarea(props: ComponentProps<"textarea">) {
  return <textarea {...useFieldProps(props)} />;
}

/**
 * A choice among labelled options (a radio group), such as a scale where every point has its word.
 * `empty` adds a first, preselected option that sends nothing ("not answered").
 */
export function ChoiceField({
  label,
  name,
  hint,
  options,
  empty,
  inline,
}: {
  label: string;
  name: string;
  hint?: string;
  options: readonly (readonly [string | number, string])[];
  empty?: string;
  /** Side by side, wrapping (short scales); otherwise one option per line. */
  inline?: boolean;
}) {
  const errors = useContext(FieldErrors)?.[name];
  const id = useId();
  const describedBy =
    [hint && `${id}-hint`, errors && `${id}-error`].filter(Boolean).join(" ") ||
    undefined;
  const all =
    empty === undefined ? options : [["", empty] as const, ...options];
  return (
    <fieldset className="field" aria-describedby={describedBy}>
      <legend className={cn("mb-1 font-semibold", errors && "text-error")}>
        {label}
      </legend>
      {hint && (
        <small id={`${id}-hint`} className="muted">
          {hint}
        </small>
      )}
      <div className={inline ? "flex flex-wrap gap-x-4" : "flex flex-col"}>
        {all.map(([value, text], i) => (
          <label
            key={value}
            className={cn(
              "flex min-h-9 items-center gap-2",
              value === "" && "text-on-surface-variant",
            )}
          >
            <input
              type="radio"
              name={name}
              value={value}
              defaultChecked={empty !== undefined && value === ""}
              // The first option takes the focus when the answer is rejected (ActionForm), and reads the error.
              aria-invalid={errors && i === 0 ? true : undefined}
              aria-describedby={errors && i === 0 ? `${id}-error` : undefined}
            />
            {text}
          </label>
        ))}
      </div>
      {errors && (
        <small id={`${id}-error`} className="text-error">
          {errors.join(" ")}
        </small>
      )}
    </fieldset>
  );
}

/**
 * The one way to delete: it always asks first (`confirm` is required), looks the same everywhere
 * and, when the label alone does not say what goes ("Borrar" in a list), names it for screen readers.
 * It takes no free props on purpose: its API is the confirmation and the action.
 */
export function DeleteButton({
  action,
  confirm,
  children,
  target,
  className,
}: {
  action: Action;
  /** The question asked before deleting: what goes and what it takes with it. */
  confirm: string;
  /** The visible label ("Borrar producto", "Quitar"). */
  children: string;
  /** What is deleted, read after the label by screen readers ("las notas de Ana"). */
  target?: string;
  className?: string;
}) {
  return (
    <ActionForm action={action} confirm={confirm} className={className}>
      <SubmitButton variant="danger">
        <DeleteIcon />
        {children}
        {target && <span className="sr-only"> {target}</span>}
      </SubmitButton>
    </ActionForm>
  );
}

// The one button on Base UI: with focusableWhenDisabled it stays focusable while the form is pending,
// and while `disabled` says it cannot be sent yet (pair it with aria-describedby saying why).
export function SubmitButton({
  children,
  variant,
  className,
  disabled,
  ...props
}: Omit<ComponentProps<typeof Button>, "type" | "disabled" | "className"> & {
  className?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <ButtonPrimitive
      data-slot="button"
      {...props}
      type="submit"
      disabled={pending || disabled}
      focusableWhenDisabled
      aria-busy={pending}
      className={cn(buttonVariants({ variant }), className)}
    >
      {children}
      {pending && "…"}
    </ButtonPrimitive>
  );
}
