// A native <button>: it works in server and client components and ships no JS. SubmitButton (form.tsx)
// is the one on Base UI, because it must stay focusable while pending.
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/shared/ui/cn";

/** Also for a link that looks like a button: put `buttonVariants()` on the `<a>`/`<Link>`. */
export const buttonVariants = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border px-4 py-2 text-sm font-semibold whitespace-nowrap no-underline hover:no-underline disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50 motion-safe:transition-[background-color,opacity] motion-safe:duration-100 motion-safe:ease-out",
  {
    variants: {
      variant: {
        primary: "border-primary bg-primary text-on-primary hover:opacity-90",
        secondary:
          "border-outline bg-surface-container-lowest text-on-surface hover:bg-surface-container-low",
        danger:
          "border-error bg-surface-container-lowest text-error hover:bg-error-container",
      },
    },
    defaultVariants: { variant: "primary" },
  },
);

export function Button({
  variant,
  className,
  ...props
}: ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return (
    <button
      data-slot="button"
      className={cn(buttonVariants({ variant }), className)}
      {...props}
    />
  );
}
