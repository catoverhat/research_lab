"use client";

import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/ui/cn";
import { PrintIcon } from "./icons";

export function PrintButton({
  children = "Imprimir",
  variant = "secondary",
  className,
}: {
  children?: string;
  variant?: "primary" | "secondary";
  className?: string;
}) {
  return (
    <Button
      type="button"
      variant={variant}
      className={cn("print:hidden", className)}
      onClick={() => window.print()}
    >
      <PrintIcon />
      {/* Only the icon on a phone, so it sits beside the title instead of taking a row; the name stays. */}
      <span className="max-sm:sr-only">{children}</span>
    </Button>
  );
}
