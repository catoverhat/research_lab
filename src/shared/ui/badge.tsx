// Tone of a status badge by its stored code (the same code means the same thing in every
// domain: "completed" is a done project and a recorded experiment). The badge always shows
// its label: the tone only adds emphasis, never carries the meaning alone.
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/shared/ui/cn";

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
  processed: "success",
  needs_review: "warning",
};

const badgeVariants = cva(
  "inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 font-sans text-xs font-semibold tracking-normal",
  {
    variants: {
      tone: {
        neutral:
          "border-outline-variant bg-surface-container-low text-on-surface-variant",
        success:
          "border-success bg-success-container text-on-success-container",
        warning:
          "border-warning bg-warning-container text-on-warning-container",
        error: "border-error bg-error-container text-on-error-container",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

/** A status badge: with `status`, the tone comes from the stored code; `tone` sets it directly (a mark that is not a status, like «Cambia»). The text always names it. */
export function Badge({
  status,
  tone,
  className,
  ...props
}: ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { status?: string | null }) {
  return (
    <span
      data-slot="badge"
      className={cn(
        badgeVariants({ tone: tone ?? (status ? tones[status] : undefined) }),
        className,
      )}
      {...props}
    />
  );
}
