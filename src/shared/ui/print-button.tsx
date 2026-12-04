"use client";

import { PrintIcon } from "./icons";

export function PrintButton({ children = "Imprimir", className = "btn btn-secondary" }: { children?: string; className?: string }) {
  return (
    <button type="button" className={`${className} print:hidden`} onClick={() => window.print()}>
      <PrintIcon />
      {children}
    </button>
  );
}
