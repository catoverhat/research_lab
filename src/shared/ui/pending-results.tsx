"use client";
// A search or filter in a GET form (next/form) changes only the URL's parameters, so loading.tsx does
// not show: without a signal the old list just sits there and the filter looks ignored (NN/g H1).
// The form's pending state is read by `useFormStatus`, which only works inside the form, and the list is
// outside it (its rows may have forms of their own). So the scope shares the state between the two:
//
//   <PendingScope>
//     <Form>… <PendingReporter /> …</Form>
//     <PendingList>{the list, rendered on the server}</PendingList>
//   </PendingScope>
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/shared/ui/cn";
import { useLinkStatus } from "@/shared/ui/link";

const Pending = createContext<{ pending: boolean; set: (v: boolean) => void }>({
  pending: false,
  set: () => {},
});

/** Wraps the form and the list; renders no element of its own. */
export function PendingScope({ children }: { children: ReactNode }) {
  const [pending, set] = useState(false);
  return <Pending value={{ pending, set }}>{children}</Pending>;
}

/** Inside the <Form>: tells the scope while the form's navigation is in flight. */
export function PendingReporter() {
  const { pending } = useFormStatus();
  const { set } = useContext(Pending);
  useEffect(() => {
    set(pending);
    return () => set(false);
  }, [pending, set]);
  return null;
}

/** Inside a <Link> (a «Limpiar» that is not the form): tells the scope while that navigation is in flight. */
export function PendingLinkReporter() {
  const { pending } = useLinkStatus();
  const { set } = useContext(Pending);
  useEffect(() => {
    set(pending);
    return () => set(false);
  }, [pending, set]);
  return null;
}

/** The count of results, as a live region that says «Buscando…» while the list waits, so everyone notices. */
export function PendingStatus({ children }: { children: ReactNode }) {
  const { pending } = useContext(Pending);
  return <span role="status">{pending ? "Buscando…" : children}</span>;
}

/** The list while it waits for new results: dimmed and busy, never covered or disabled. */
export function PendingList({ className, ...props }: ComponentProps<"div">) {
  const { pending } = useContext(Pending);
  return (
    <div
      data-slot="pending-list"
      aria-busy={pending || undefined}
      className={cn(
        "motion-safe:transition-opacity motion-safe:duration-200",
        // 90, not less: text-warning («Sin precio») keeps 4.5:1 on the page (at 80 it dropped to 4.1:1).
        pending && "opacity-90",
        className,
      )}
      {...props}
    />
  );
}
