import { AlertDialog } from "@base-ui/react/alert-dialog";
import type { ComponentProps, ReactNode, Ref } from "react";
import { buttonVariants } from "@/shared/ui/button";
import { cn } from "@/shared/ui/cn";

/**
 * The veil and the panel of an alert dialog (APG alertdialog): the title is the question and the
 * description what is at stake. Used by DeleteButton and by the warning for unsaved changes; the
 * trigger, the buttons and the state stay with each.
 */
export function AlertDialogPanel({
  title,
  description,
  initialFocus,
  finalFocus,
  children,
}: {
  title: string;
  description?: string;
  /** The safe answer, which takes the focus. */
  initialFocus: ComponentProps<typeof AlertDialog.Popup>["initialFocus"];
  finalFocus?: ComponentProps<typeof AlertDialog.Popup>["finalFocus"];
  children: ReactNode;
}) {
  return (
    <AlertDialog.Portal>
      <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-scrim/50 motion-safe:transition-opacity motion-safe:duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
      <AlertDialog.Popup
        data-slot="alert-dialog"
        initialFocus={initialFocus}
        finalFocus={finalFocus}
        className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-md border border-outline-variant bg-surface-container-lowest p-6 text-on-surface motion-safe:transition-opacity motion-safe:duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0"
      >
        <AlertDialog.Title className="text-lg leading-6 font-semibold">
          {title}
        </AlertDialog.Title>
        {description && (
          <AlertDialog.Description className="mt-2 text-sm text-on-surface-variant">
            {description}
          </AlertDialog.Description>
        )}
        {children}
      </AlertDialog.Popup>
    </AlertDialog.Portal>
  );
}

/**
 * The safe answer of an alert dialog: it closes it. `busy` leaves it focusable but inert (like
 * SubmitButton) while something is being sent: the dialog must not close then.
 */
export function AlertDialogCancel({
  ref,
  busy,
  children,
}: {
  ref?: Ref<HTMLButtonElement>;
  busy?: boolean;
  children: ReactNode;
}) {
  return (
    <AlertDialog.Close
      ref={ref}
      data-slot="button"
      aria-disabled={busy || undefined}
      className={cn(
        buttonVariants({ variant: "secondary" }),
        busy && "opacity-50",
      )}
    >
      {children}
    </AlertDialog.Close>
  );
}
