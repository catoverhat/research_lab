"use client";
// A list filter shown as chips in a GET form (next/form): radios styled as pills, one per option, each
// with its count. Choosing one applies the form at once, like FilterSelect. The radios stay native, so
// the arrows move between them and a screen reader names the group by its legend.
import { useEffect, useRef } from "react";

export function FilterChips({
  name,
  legend,
  options,
  defaultValue,
}: Readonly<{
  name: string;
  /** Names the group for a screen reader; the chips speak for themselves on screen. */
  legend: string;
  options: { value: string; label: string; count: number }[];
  defaultValue: string;
}>) {
  const group = useRef<HTMLFieldSetElement>(null);
  const focused = useRef(false);
  // A mounted radio keeps its choice when defaultValue changes: show the URL's (after «Limpiar»),
  // but not while the person is choosing here, so a late answer cannot undo their choice.
  useEffect(() => {
    if (focused.current) return;
    for (const radio of group.current?.querySelectorAll("input") ?? [])
      radio.checked = radio.value === defaultValue;
  }, [defaultValue]);

  return (
    <fieldset
      ref={group}
      data-slot="filter-chips"
      onFocus={() => {
        focused.current = true;
      }}
      onBlur={() => {
        focused.current = false;
      }}
      onChange={(e) => {
        if (e.target instanceof HTMLInputElement)
          e.target.form?.requestSubmit();
      }}
      // One row that scrolls sideways on a phone (the first chips in view); it wraps on a wider screen.
      // min-w-0: a fieldset is as wide as its content by default, so it would widen the page instead.
      // The padding keeps the focus ring inside the scrolling box; -ml-1 lines the first chip up with
      // the search. Left only: a right overhang would stick out of the form on a phone.
      className="-ml-1 flex min-w-0 gap-2 overflow-x-auto p-1 sm:flex-wrap"
    >
      <legend className="sr-only">{legend}</legend>
      {options.map((o) => (
        <label
          key={o.value}
          // relative: the hidden radio is absolute; without it, it would escape the scrolling row and widen the page.
          className="relative inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-lowest px-4 text-sm font-semibold whitespace-nowrap text-on-surface has-checked:border-on-surface has-checked:bg-on-surface has-checked:text-surface has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
        >
          <input
            type="radio"
            name={name}
            value={o.value}
            defaultChecked={o.value === defaultValue}
            className="sr-only"
          />
          {o.label}
          <span className="font-normal tabular-nums">{o.count}</span>
        </label>
      ))}
    </fieldset>
  );
}
