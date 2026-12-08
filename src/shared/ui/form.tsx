"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { Field as FieldPrimitive } from "@base-ui/react/field";
import { Form } from "@base-ui/react/form";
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
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/shared/forms";
import { clock } from "@/shared/format";
import { isNetworkError, NO_CONNECTION } from "@/shared/network-error";
import { mustBePositive, nativeMessage } from "./field-messages";
import { AlertDialogCancel, AlertDialogPanel } from "./alert-dialog";
import { DeleteIcon, LoadingIcon } from "./icons";
import { useNotify } from "./toast";
import { useUnsavedChanges } from "./unsaved-changes";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

const FieldErrors = createContext<
  Record<string, string[] | undefined> | undefined
>(undefined);

// The text of a form, to tell whether it changed (files are not compared).
const snapshotOfData = (data: FormData) =>
  JSON.stringify([...data].filter(([, v]) => typeof v === "string"));
const snapshotOf = (form: HTMLFormElement | null) =>
  form ? snapshotOfData(new FormData(form)) : "";

export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess,
  warnUnsaved,
  onState,
  beforeSend,
}: {
  action: Action;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  /**
   * Warns before leaving the page with what was typed unsaved. The rule: every form with free text
   * (a `Textarea`) has it, and so do the sensory evaluation and the photo capture; short forms of
   * plain fields do not. The form is dirty when what it holds differs from what it held on mounting
   * or from what was sent in the last successful save.
   * Limits (see UnsavedChangesProvider): Back/Forward and the phone's back gesture cannot be
   * blocked; `next/form` submits and `redirect`s skip the guard; files are not compared.
   */
  warnUnsaved?: boolean;
  onState?: (state: FormState) => void;
  /**
   * Asks before sending (a dialog): nothing is sent unless it answers true. It runs in the submit
   * event, not in the action, so what it shows is not held back by the pending send.
   */
  beforeSend?: (formData: FormData) => boolean | Promise<boolean>;
}) {
  const notify = useNotify();
  // «Guardado a las 14:32», for a save the page shows nowhere else (`stamp` in the action's answer):
  // it stays until the next send, when the toast has long gone and the fields look the same.
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [state, formAction, pending] = useActionState(
    async (previous: FormState, formData: FormData) => {
      setSavedAt(null);
      let next: FormState;
      try {
        next = await action(previous, formData);
      } catch (error) {
        // shortcut: a send whose answer was lost after the server saved is retried by hand and saves twice; give writes an idempotency key if that happens.
        // Offline: say so next to the button. Rethrowing would unmount the form and lose what was typed.
        if (!isNetworkError(error)) throw error;
        return { error: NO_CONNECTION };
      }
      // Here, not in an effect: a row that leaves with its form would unmount it before an effect ran.
      if (next?.ok) {
        if (next.message) notify(next.message);
        if (next.stamp) setSavedAt(clock(new Date()));
      }
      return next;
    },
    undefined,
  );
  const ref = useRef<HTMLFormElement>(null);
  const guard = useUnsavedChanges();
  const id = useId();
  const saved = useRef("");
  // What the last submit sent: that is what the server saved, not what is typed by the time it answers.
  const sent = useRef("");
  // Where «Seguir editando» brings the focus back to.
  const lastField = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!warnUnsaved) return;
    saved.current = snapshotOf(ref.current);
    return () => guard.setDirty(id, false);
    // On mounting, the baseline is what the server rendered.
  }, [warnUnsaved, id, guard]);

  // Only when a new result arrives: re-running on other changes would steal the focus while typing.
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
    if (state?.ok && warnUnsaved) {
      saved.current = resetOnSuccess ? snapshotOf(ref.current) : sent.current;
      guard.setDirty(
        id,
        snapshotOf(ref.current) !== saved.current,
        () => lastField.current,
      );
    }
    // After a rejected submit, take the keyboard and screen reader to the first field to fix. Base UI's
    // Form does it too, but only for its own fields (not the radios of ChoiceField) and a render later:
    // the timeout lets this one, which knows them all, have the last word.
    if (!state?.fieldErrors) return;
    const timer = setTimeout(() => {
      const first = ref.current?.querySelector<HTMLElement>(
        '[aria-invalid="true"]',
      );
      first?.focus();
      // Base UI selected the text: the first key would erase it. Number and date inputs have no selection.
      if (
        first instanceof HTMLTextAreaElement ||
        (first instanceof HTMLInputElement &&
          first.type !== "number" &&
          first.type !== "date")
      )
        first.setSelectionRange(first.value.length, first.value.length);
    });
    return () => clearTimeout(timer);
  }, [state, resetOnSuccess, warnUnsaved, guard, id]);

  useEffect(() => {
    if (state) onState?.(state);
  }, [state, onState]);

  // The server's errors, for Base UI's Form to show next to their fields and take the focus to the first.
  const errors = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(state?.fieldErrors ?? {}).filter(
          (entry): entry is [string, string[]] => entry[1] !== undefined,
        ),
      ),
    [state],
  );

  return (
    <Form
      ref={ref}
      action={formAction}
      errors={errors}
      className={className}
      onFocus={
        warnUnsaved
          ? (event) => {
              if (event.target instanceof HTMLElement)
                lastField.current = event.target;
            }
          : undefined
      }
      onInput={
        warnUnsaved
          ? () =>
              guard.setDirty(
                id,
                snapshotOf(ref.current) !== saved.current,
                () => lastField.current,
              )
          : undefined
      }
      // Submitting through a transition keeps what was typed when the server rejects it
      // (React resets uncontrolled fields after a plain form action).
      onSubmit={(event) => {
        event.preventDefault();
        // Enter in a field while it sends would ask again, or send twice.
        if (pending) return;
        const formData = new FormData(event.currentTarget);
        const send = () => {
          sent.current = snapshotOfData(formData);
          startTransition(() => formAction(formData));
        };
        // Without a question the send is immediate: a promise would delay it, and a double click would send twice.
        const ok = beforeSend ? beforeSend(formData) : true;
        if (typeof ok === "boolean") {
          if (ok) send();
          return;
        }
        void ok.then((yes) => yes && send());
      }}
    >
      <FieldErrors value={state?.fieldErrors}>{children}</FieldErrors>
      {/* Not while pending: a new failure mounts the alert again, so it is read out again (SC 4.1.3). */}
      {state?.error && !pending && (
        <p role="alert" className="text-sm text-error sm:col-span-full">
          {state.error}
        </p>
      )}
      {savedAt && (
        <p
          aria-live="polite"
          className="col-span-full text-sm text-on-surface-variant"
        >
          Guardado a las {savedAt}
        </p>
      )}
    </Form>
  );
}

/**
 * How a field is named: by its visible label (text, with a `sr-only` part if a column header is
 * missing) or, when the design shows none, by an aria-label (a placeholder is not a name). One of
 * the two, never both (decided by the user, 2026-12-05).
 */
export type FieldName =
  | { label: ReactNode; "aria-label"?: never }
  | { label?: never; "aria-label": string };

// What a control takes from its Field: its name (when the design shows no label) and a ref, so the
// Field can read the control's constraints to word the error. Context, not cloneElement: a control
// that a server component passes in can reach the Field still unresolved, and a clone would miss it.
const FieldControl = createContext<
  | { control: RefObject<HTMLInputElement | null>; ariaLabel?: string }
  | undefined
>(undefined);

// What the messages read from the control (a select or textarea has the same `type` and attributes).
const factsOf = (el: HTMLInputElement | null) =>
  el && {
    tagName: el.tagName,
    type: el.type,
    min: el.getAttribute("min"),
    max: el.getAttribute("max"),
    step: el.getAttribute("step"),
    minlength: el.getAttribute("minlength"),
    maxlength: el.getAttribute("maxlength"),
  };

export function Field({
  label,
  "aria-label": ariaLabel,
  name,
  hint,
  wide,
  positive,
  className,
  labelClassName,
  children,
}: FieldName & {
  name: string;
  hint?: ReactNode;
  /** Spans the whole form grid (textareas). */
  wide?: boolean;
  /** A number that has to be above 0 (`min` only reaches «0 or more»); empty is left to `required`. */
  positive?: boolean;
  /** For a field inside a row of controls, whose layout the form grid does not give. */
  className?: string;
  labelClassName?: string;
  /** One control: Input, Select or Textarea (below), which takes its id, description and errors from here. */
  children: ReactNode;
}) {
  const serverErrors = useContext(FieldErrors)?.[name];
  // Typed as an input because Base UI types every control so; a select or textarea has the same `type` and attributes.
  const control = useRef<HTMLInputElement>(null);
  return (
    <FieldPrimitive.Root
      name={name}
      validate={positive ? mustBePositive : undefined}
      className={cn("field", wide && "sm:col-span-full", className)}
    >
      {label && (
        <FieldPrimitive.Label className={cn("font-semibold", labelClassName)}>
          {label}
        </FieldPrimitive.Label>
      )}
      <FieldControl value={{ control, ariaLabel }}>{children}</FieldControl>
      {hint && (
        <FieldPrimitive.Description render={<small className="muted" />}>
          {hint}
        </FieldPrimitive.Description>
      )}
      {/* On submit, and again on each change after that;
          the server's errors go in the same place. */}
      <FieldPrimitive.Error render={<small className="text-sm text-error" />}>
        <FieldPrimitive.Validity>
          {({ validity, error }) =>
            nativeMessage(factsOf(control.current), validity, error) ??
            serverErrors?.join(" ") ??
            error
          }
        </FieldPrimitive.Validity>
      </FieldPrimitive.Error>
    </FieldPrimitive.Root>
  );
}

// The control's own ref (a caller may focus it) and the Field's, which reads its constraints.
// Base UI types every control as an input, hence the cast to the caller's element type.
function joinRefs<T extends HTMLElement>(
  field: { control: RefObject<HTMLInputElement | null> },
  own: Ref<T> | undefined,
) {
  return (el: HTMLInputElement | null) => {
    field.control.current = el;
    if (typeof own === "function") own(el as T | null);
    else if (own) own.current = el as T | null;
  };
}

/** The controls a Field holds. Outside one, they are the plain element. */
export function Input(props: ComponentProps<"input">) {
  const field = useContext(FieldControl);
  if (!field) return <input {...props} />;
  return (
    <FieldPrimitive.Control
      aria-label={field.ariaLabel}
      {...props}
      ref={joinRefs(field, props.ref)}
    />
  );
}
export function Select(props: ComponentProps<"select">) {
  const field = useContext(FieldControl);
  if (!field) return <select {...props} />;
  return (
    <FieldPrimitive.Control
      aria-label={field.ariaLabel}
      ref={joinRefs(field, props.ref)}
      render={<select {...props} />}
    />
  );
}
export function Textarea(props: ComponentProps<"textarea">) {
  const field = useContext(FieldControl);
  if (!field) return <textarea {...props} />;
  return (
    <FieldPrimitive.Control
      aria-label={field.ariaLabel}
      ref={joinRefs(field, props.ref)}
      render={<textarea {...props} />}
    />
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
              "flex min-h-11 items-center gap-2",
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
 * The one way to delete: it always asks first in an alert dialog (`confirm` is required, and is
 * its title; "Cancelar" has the focus), looks the same everywhere and, when the label alone does
 * not say what goes ("Borrar" in a list), names it for screen readers.
 * It takes no free props on purpose: its API is the confirmation and the action.
 */
export function DeleteButton({
  action,
  confirm,
  consequence,
  children,
  target,
  className,
}: {
  action: Action;
  /** The question asked before deleting ("¿Borrar este producto?"): the title of the dialog. */
  confirm: string;
  /** What else goes or stays, read after the title. */
  consequence?: string;
  /** The visible label ("Borrar producto", "Quitar"). */
  children: string;
  /** What is deleted, read after the label by screen readers ("las notas de Ana"). */
  target?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  // Where the focus goes after a delete that removes this button with its row (WCAG 2.4.3):
  // the heading of the section that held it or, without one, <main>. Worked out on opening,
  // while the trigger is still in the page.
  const landing = useRef<HTMLElement | null>(null);
  const deleted = useRef(false);
  // True from sending until the server answers: the dialog does not close meanwhile, or a refusal
  // would be lost with the form that shows it.
  const working = useRef(false);

  // The row can leave the page with this component: the cleanup then moves the focus. In a timeout,
  // because the dialog gives the focus back as it unmounts and that must not win.
  useEffect(
    () => () => {
      const to = landing.current;
      if (deleted.current && to) {
        deleted.current = false;
        setTimeout(() => to.isConnected && to.focus());
      }
    },
    [],
  );

  return (
    <div className={className}>
      <AlertDialog.Root
        open={open}
        onOpenChange={(next) => {
          if (!next && working.current) return;
          if (next) {
            deleted.current = false;
            const from = trigger.current;
            // The section's heading if it can take the focus (tabIndex -1 in its page), else <main>.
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
          className={buttonVariants({ variant: "danger" })}
        >
          <DeleteIcon />
          {children}
          {target && <span className="sr-only"> {target}</span>}
        </AlertDialog.Trigger>
        <AlertDialogPanel
          title={confirm}
          description={consequence}
          // Cancel first: the safe answer takes the focus, not the delete.
          initialFocus={cancel}
          finalFocus={() => (deleted.current ? landing.current : true)}
        >
          <ActionForm
            action={async (previous, formData) => {
              working.current = true;
              try {
                const state = await action(previous, formData);
                // Noted here, not in onState: when the row leaves with this button, the new state
                // arrives in the same render that unmounts it, and onState never runs.
                if (state?.ok) deleted.current = true;
                return state;
              } finally {
                working.current = false;
              }
            }}
            className="mt-6 flex flex-wrap justify-end gap-3 [&>p]:order-first [&>p]:w-full"
            onState={(state) => state?.ok && setOpen(false)}
          >
            <CancelButton ref={cancel} />
            <SubmitButton variant="danger">
              <DeleteIcon />
              {children}
            </SubmitButton>
          </ActionForm>
        </AlertDialogPanel>
      </AlertDialog.Root>
    </div>
  );
}

// Inert while the form sends: the dialog refuses to close then.
export function CancelButton({ ref }: { ref: Ref<HTMLButtonElement> }) {
  const { pending } = useFormStatus();
  return (
    <AlertDialogCancel ref={ref} busy={pending}>
      Cancelar
    </AlertDialogCancel>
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
      {pending && <LoadingIcon className="motion-safe:animate-spin" />}
      {children}
      {pending && "…"}
    </ButtonPrimitive>
  );
}
