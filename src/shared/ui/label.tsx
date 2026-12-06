// The `label-md` role of DESIGN.md: the small name of a value (a fact, a figure, a column on a phone, the report type above a title).
// For another element (`p`, `dt`, `label`), put `labelVariants()` on it.
import { cva } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/shared/ui/cn";

export const labelVariants = cva(
  "text-xs font-semibold text-on-surface-variant",
);

export function Label({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      data-slot="label"
      className={cn(labelVariants(), className)}
      {...props}
    />
  );
}
