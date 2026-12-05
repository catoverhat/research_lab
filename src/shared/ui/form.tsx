"use client";

import { cx } from "class-variance-authority";
import {
  cloneElement,
  createContext,
  isValidElement,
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

export function Field({
  label,
  name,
  hint,
  wide,
  children,
}: {
  label: string;
  name: string;
  hint?: ReactNode;
  /** Spans the whole form grid (textareas). */
  wide?: boolean;
  /** One control (input, select or textarea): it gets aria-invalid and points to its error. */
  children: ReactNode;
}) {
  const errors = useContext(FieldErrors)?.[name];
  const id = useId();
  // The label names the control; hint and error describe it (outside the label, so they are read once).
  const own = isValidElement<Record<string, unknown>>(children)
    ? children.props["aria-describedby"]
    : undefined;
  const describedBy =
    [own, hint && `${id}-hint`, errors && `${id}-error`]
      .filter(Boolean)
      .join(" ") || undefined;
  const control = isValidElement<Record<string, unknown>>(children)
    ? cloneElement(children, {
        id,
        "aria-describedby": describedBy,
        "aria-invalid": errors ? true : undefined,
      })
    : children;
  return (
    <div className={wide ? "field sm:col-span-full" : "field"}>
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {control}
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
      <legend className={cx("mb-1 font-semibold", errors && "text-error")}>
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
            className={cx(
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
      <SubmitButton className="btn btn-danger">
        <DeleteIcon />
        {children}
        {target && <span className="sr-only"> {target}</span>}
      </SubmitButton>
    </ActionForm>
  );
}

export function SubmitButton({
  children,
  className = "btn",
}: {
  children: ReactNode;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={className}
    >
      {children}
      {pending && "…"}
    </button>
  );
}
