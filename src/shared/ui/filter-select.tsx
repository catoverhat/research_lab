"use client";
// A list filter in a GET form (next/form): choosing an option applies the form at once (decided by the
// user, 2026-12-05). With the keyboard on a closed select each arrow is a choice: the list follows it and
// the status line announces the count; the focus stays on the select.
import { type ComponentProps, useEffect, useRef } from "react";
import { Select } from "@/shared/ui/form";

export function FilterSelect({
  defaultValue,
  ...props
}: ComponentProps<"select">) {
  const select = useRef<HTMLSelectElement>(null);
  const focused = useRef(false);
  // A mounted select keeps its choice when defaultValue changes: show the URL's (after «Limpiar»),
  // but not while the person is choosing here, so a late answer cannot undo their choice.
  useEffect(() => {
    if (select.current && !focused.current)
      select.current.value = String(defaultValue ?? "");
  }, [defaultValue]);
  return (
    <Select
      {...props}
      ref={select}
      defaultValue={defaultValue}
      onFocus={() => {
        focused.current = true;
      }}
      onBlur={() => {
        focused.current = false;
      }}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
    />
  );
}
