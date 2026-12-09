"use client";
// The heading of a section that links reach by its fragment (`#anadir-precio`): the page scrolls there, but
// the focus would stay where the link was, so the next Tab would start back up the page. Arriving by that
// fragment moves the focus here: from another page (Next scrolls to the fragment but does not focus it) and
// from a link on the same page. Not into a field: on a phone that would open the keyboard.
import { type ComponentProps, useEffect, useRef } from "react";

export function ArrivalHeading({
  anchor,
  ...props
}: ComponentProps<"h2"> & { anchor: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const arrive = () => {
      if (window.location.hash === `#${anchor}`)
        heading.current?.focus({ preventScroll: true });
    };
    arrive();
    window.addEventListener("hashchange", arrive);
    return () => window.removeEventListener("hashchange", arrive);
  }, [anchor]);
  return (
    <h2 ref={heading} tabIndex={-1} data-slot="arrival-heading" {...props} />
  );
}
