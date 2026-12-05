// Tone of a status badge by its stored code (the same code means the same thing in every
// domain: "completed" is a done project and a recorded experiment). The badge always shows
// its label: the tone only adds emphasis, never carries the meaning alone.
import { cva } from "class-variance-authority";

const tones: Record<string, "success" | "warning" | "error"> = {
  active: "success",
  completed: "success",
  validated: "success",
  supported: "success",
  confirmed: "success",
  testing: "warning",
  inconclusive: "warning",
  preliminary: "warning",
  failed: "error",
  refuted: "error",
  discarded: "error",
  favorable: "success",
  unfavorable: "warning",
  blocking: "error",
  adopt: "success",
  adopt_with_conditions: "warning",
  reject: "error",
};

const badge = cva("badge", {
  variants: {
    tone: {
      neutral: "",
      success: "badge-success",
      warning: "badge-warning",
      error: "badge-error",
    },
  },
  defaultVariants: { tone: "neutral" },
});

/** `badge` plus its tone for a status code; unknown or neutral codes get the plain badge. */
export const badgeClass = (code: string | null) =>
  badge({ tone: (code && tones[code]) || "neutral" });
