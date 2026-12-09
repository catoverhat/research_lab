"use client";
// A <details> that arrives open from a link (`?nuevo=1#nuevo-producto`, or `#<its id>`): the page scrolls to it,
// but the focus would stay up on the page, so the next Tab would go back to the search. Move it to the summary
// (not into a field: on a phone that would open the keyboard before a field is touched).
import { type ComponentProps, useEffect, useRef } from "react";

export function ArrivalDetails({
  open,
  id,
  ...props
}: ComponentProps<"details">) {
  const details = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const arrive = () => {
      if (!details.current) return;
      details.current.open = true;
      details.current.querySelector("summary")?.focus();
    };
    if (open || (id && window.location.hash === `#${id}`)) arrive();
    if (!id) return;
    // A link on this page to the panel opens it again, even when the URL does not change.
    const onClick = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest(`a[href="#${id}"]`))
        arrive();
    };
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  }, [open, id]);
  return (
    <details
      ref={details}
      id={id}
      open={open}
      data-slot="arrival-details"
      {...props}
    />
  );
}
