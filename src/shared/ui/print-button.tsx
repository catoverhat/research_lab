"use client";

import { cx } from "class-variance-authority";
import { PrintIcon } from "./icons";

export function PrintButton({
  children = "Imprimir",
  className = "btn btn-secondary",
}: {
  children?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={cx(className, "print:hidden")}
      onClick={() => window.print()}
    >
      <PrintIcon />
      {children}
    </button>
  );
}
