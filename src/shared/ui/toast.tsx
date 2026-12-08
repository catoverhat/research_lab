"use client";
// Confirms a save that leaves the person on the page (a price, notes, an evaluation). Base UI's Toast:
// the viewport is a polite live region (the message is announced without taking the focus, WCAG 4.1.3)
// reachable with F6, and its timers pause on hover and on focus (2.2.2). Each toast has «Cerrar».
// A toast only confirms what the page also shows (2.2.1); errors stay next to the form.
import { Toast } from "@base-ui/react/toast";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useRef,
} from "react";
import { buttonVariants } from "@/shared/ui/button";

// Every toast is new, with its own id: the same confirmation twice in a row is announced and seen twice.
const Notify = createContext<(message: string) => void>(() => {});

/** Shows a success toast. Outside the provider (login) it does nothing. */
export const useNotify = () => useContext(Notify);

export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <Toast.Provider>
      <Notifier>{children}</Notifier>
      <Toast.Portal>
        <Toast.Viewport
          data-slot="toast-viewport"
          // Base UI names it «Notifications».
          aria-label="Avisos"
          // On a phone, at the top under the header: at the bottom it covered the button just pressed (WCAG 2.4.11).
          className="fixed inset-x-4 top-16 z-40 flex flex-col gap-2 sm:inset-x-auto sm:top-auto sm:right-4 sm:bottom-4 sm:w-96 print:hidden"
        >
          <Toasts />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}

function Notifier({ children }: { children: ReactNode }) {
  const { add } = Toast.useToastManager();
  const count = useRef(0);
  const notify = useCallback(
    (title: string) => add({ id: String(++count.current), title }),
    [add],
  );
  return <Notify value={notify}>{children}</Notify>;
}

function Toasts() {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => (
    <Toast.Root
      key={toast.id}
      toast={toast}
      data-slot="toast"
      className="flex items-center gap-3 rounded-md border border-outline bg-surface-container-lowest p-3 text-sm text-on-surface motion-safe:transition-[opacity,transform] motion-safe:duration-200 data-ending-style:opacity-0 data-starting-style:-translate-y-2 data-starting-style:opacity-0 sm:data-starting-style:translate-y-2"
    >
      <Toast.Content className="flex min-w-0 flex-1 items-center gap-3">
        <Toast.Title className="min-w-0 flex-1 font-sans text-sm leading-5 font-semibold" />
        <Toast.Close
          data-slot="toast-close"
          // Starts with the visible word (WCAG 2.5.3) and says which toast it closes.
          aria-label={`Cerrar: ${toast.title}`}
          className={buttonVariants({ variant: "secondary" })}
        >
          Cerrar
        </Toast.Close>
      </Toast.Content>
    </Toast.Root>
  ));
}
