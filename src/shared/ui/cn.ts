import { cx } from "class-variance-authority";
import { twMerge } from "tailwind-merge";

/** Joins classes like `cx` and resolves clashes (tailwind-merge): the last one wins, so a caller's `className` overrides the component's. */
export function cn(...inputs: Parameters<typeof cx>) {
  return twMerge(cx(inputs));
}
