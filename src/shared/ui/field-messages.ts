// The words of a field's errors. Pure (no DOM, no React) so they can be tested.

/** What the messages read from a control: its element name, its `type` and the attributes of its constraints. */
export type ControlFacts = {
  tagName: string;
  type: string;
  min: string | null;
  max: string | null;
  step: string | null;
  minlength: string | null;
  maxlength: string | null;
};

export type Flags = Record<
  | "valueMissing"
  | "badInput"
  | "typeMismatch"
  | "rangeUnderflow"
  | "rangeOverflow"
  | "stepMismatch"
  | "tooShort"
  | "tooLong"
  | "patternMismatch"
  | "customError",
  boolean
>;

/**
 * The words of the app's errors, one voice for the browser's checks (below) and the server's (Zod
 * in `shared/forms.ts`): imperative, «tú», with a full stop, saying what to do.
 */
export const texts = {
  required: "Rellena este campo.",
  number: "Escribe un número.",
  date: "Elige una fecha.",
  option: "Elige una opción.",
  // Non-breaking space: «0.» never wraps on its own.
  positive: "Escribe un número mayor que 0.",
  badNumber: "Escribe solo un número.",
  badDate: "Escribe una fecha completa.",
  email: "Escribe el email con el formato nombre@ejemplo.com.",
  pattern: "Revisa el formato.",
  integer: "Escribe un número entero.",
  atLeast: (min: string | number) => `Escribe ${min} o más.`,
  atMost: (max: string | number) => `Escribe ${max} o menos.`,
  longest: (max: string | number) => `Usa ${max} caracteres o menos.`,
  shortest: (min: string | number) => `Usa al menos ${min} caracteres.`,
  // A step of a power of ten says its decimals; any other, its multiple.
  step: (step: string | null) => {
    const n = Number(step);
    if (Number.isInteger(n) && n > 0) return texts.integer;
    const decimals = Math.round(-Math.log10(n));
    if (decimals > 0 && 10 ** -decimals === n)
      return `Usa como mucho ${decimals} ${decimals === 1 ? "decimal" : "decimales"}.`;
    return `Escribe un múltiplo de ${step}.`;
  },
};

/**
 * The browser words its own errors in its language, so each failed constraint gets the app's.
 * `custom` is the message of a `validate` function.
 */
export function nativeMessage(
  el: ControlFacts | null,
  v: Flags,
  custom: string,
) {
  if (!el) return undefined;
  if (v.valueMissing)
    return el.tagName === "SELECT"
      ? texts.option
      : el.type === "number"
        ? texts.number
        : el.type === "date"
          ? texts.date
          : texts.required;
  if (v.badInput) return el.type === "date" ? texts.badDate : texts.badNumber;
  if (v.typeMismatch) return texts.email;
  if (v.rangeUnderflow) return texts.atLeast(el.min ?? 0);
  if (v.rangeOverflow) return texts.atMost(el.max ?? "");
  if (v.stepMismatch) return texts.step(el.step);
  if (v.tooShort) return texts.shortest(el.minlength ?? "");
  if (v.tooLong) return texts.longest(el.maxlength ?? "");
  if (v.patternMismatch) return texts.pattern;
  if (v.customError) return custom;
  return undefined;
}

// `validate` of a Field that takes `positive`: the native `min` cannot say «more than», only «at least».
export const mustBePositive = (value: unknown) =>
  value === "" || Number(value) > 0 ? null : texts.positive;
