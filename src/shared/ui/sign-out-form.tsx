"use client";

import { type ReactNode, startTransition } from "react";
import { useUnsavedChanges } from "@/shared/ui/unsaved-changes";

/**
 * A sign-out form that asks first when a form holds unsaved changes. After confirming it calls the
 * action itself: the form may be gone by then (the phone menu closes when the dialog takes the focus).
 */
export function SignOutForm({
  action,
  children,
}: {
  action: () => Promise<void>;
  children: ReactNode;
}) {
  const guard = useUnsavedChanges();
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!guard.isDirty()) return;
        event.preventDefault();
        guard.ask(() =>
          startTransition(async () => {
            await action();
          }),
        );
      }}
    >
      {children}
    </form>
  );
}
