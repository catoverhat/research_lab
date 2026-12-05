"use client";
// The search field («q» in the URL) of a GET form: use next/form, so the list updates without reloading
// the page. It searches on Enter or the phone keyboard's «Buscar», and when × empties it. Without a search
// button it also searches a moment after the last key; with one, only the button searches (decided by the
// user, 2026-12-05). Without JavaScript it is a plain search input: Enter still submits.
import { cx } from "class-variance-authority";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Field, type FieldName, Input } from "@/shared/ui/form";
import { ClearIcon, SearchIcon } from "@/shared/ui/icons";

const typingPause = 300; // ms after the last key

type SearchFieldProps = Readonly<
  FieldName & {
    placeholder?: string;
    /** A search button inside the field, at its right edge. Typing alone then does not search. */
    submitButton?: boolean;
  }
>;

export function SearchField({
  placeholder,
  submitButton = false,
  ...name
}: SearchFieldProps) {
  const searchParams = useSearchParams();
  const initial = searchParams.get("q") ?? "";
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // What the form last sent, and whether the person is in the field.
  const sent = useRef(initial);
  const focused = useRef(false);
  const [hasText, setHasText] = useState(initial !== "");

  // Every submission, whatever starts it (Enter, any button, the timer), so the timer never sends twice.
  useEffect(() => {
    const form = input.current?.form;
    const onSubmit = () => {
      clearTimeout(timer.current);
      sent.current = input.current?.value ?? "";
    };
    form?.addEventListener("submit", onSubmit);
    return () => {
      form?.removeEventListener("submit", onSubmit);
      clearTimeout(timer.current);
    };
  }, []);

  // Any URL change (a search, a filter, «Limpiar») shows the URL's search, text not yet searched
  // included; never while the person is typing here, so a late answer cannot overwrite them.
  useEffect(() => {
    const field = input.current;
    const q = searchParams.get("q") ?? "";
    if (!field || focused.current || field.value === q) return;
    clearTimeout(timer.current);
    field.value = q;
    sent.current = q;
    setHasText(q !== "");
  }, [searchParams]);

  const submitSoon = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      // Typed and deleted back to what was sent: nothing new to ask for.
      if (input.current && input.current.value !== sent.current)
        input.current.form?.requestSubmit();
    }, typingPause);
  };

  return (
    <Field name="q" {...name}>
      <div className="relative">
        {/* With the search button, its magnifier is the only one. */}
        {!submitButton && (
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-on-surface-variant" />
        )}
        <Input
          ref={input}
          type="search"
          name="q"
          defaultValue={initial}
          placeholder={placeholder}
          autoComplete="off"
          enterKeyHint="search"
          onFocus={() => {
            focused.current = true;
          }}
          onBlur={() => {
            focused.current = false;
          }}
          onInput={(e) => {
            setHasText(e.currentTarget.value !== "");
            // A letter still being composed (an accent, an IME) is not searched yet.
            if (!submitButton && !(e.nativeEvent as InputEvent).isComposing)
              submitSoon();
          }}
          onCompositionEnd={submitButton ? undefined : submitSoon}
          className={cx(
            // The browser's own × would show next to this one.
            "appearance-none [&::-webkit-search-cancel-button]:appearance-none",
            !submitButton && "pl-10",
            hasText && submitButton
              ? "pr-22"
              : (hasText || submitButton) && "pr-11",
          )}
        />
        {hasText && (
          <button
            type="button"
            aria-label="Borrar la búsqueda"
            onClick={() => {
              const field = input.current;
              if (!field) return;
              field.value = "";
              setHasText(false);
              field.focus();
              field.form?.requestSubmit();
            }}
            className={cx(
              "absolute top-0 flex size-11 items-center justify-center rounded-md text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface",
              submitButton ? "right-11" : "right-0",
            )}
          >
            <ClearIcon />
          </button>
        )}
        {submitButton && (
          <button
            type="submit"
            aria-label="Buscar"
            className="absolute top-0 right-0 flex size-11 items-center justify-center rounded-r-md bg-primary text-on-primary hover:opacity-90"
          >
            <SearchIcon />
          </button>
        )}
      </div>
    </Field>
  );
}
