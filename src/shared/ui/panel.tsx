// A framed block on the page's surface: a statement, an option, a quoted question, a summary.
// For another element (`li`, `blockquote`), put `panelVariants()` on it.
import { cva } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/shared/ui/cn";

export const panelVariants = cva(
  "rounded-md border border-outline-variant bg-surface-container-low p-4",
);

export function Panel({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="panel"
      className={cn(panelVariants(), className)}
      {...props}
    />
  );
}
