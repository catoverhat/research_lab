"use client";
// A <details> that arrives open from a link (`?nuevo=1#nuevo-producto`): the page scrolls to it, but the
// focus would stay up on the page, so the next Tab would go back to the search. Move it to the summary
// (not into a field: on a phone that would open the keyboard before a field is touched).
import { type ComponentProps, useEffect, useRef } from "react";

export function ArrivalDetails({ open, ...props }: ComponentProps<"details">) {
  const details = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (open) details.current?.querySelector("summary")?.focus();
  }, [open]);
  return (
    <details ref={details} open={open} data-slot="arrival-details" {...props} />
  );
}
