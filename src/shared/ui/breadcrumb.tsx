import type { Route } from "next";
import { Link } from "@/shared/ui/link";
import type { ReactNode } from "react";

// `ariaLabel` starts with the visible text (WCAG 2.2, SC 2.5.3 Label in Name: it must contain it; starting with it is the W3C's best practice).
type Crumb<T extends string> = {
  href: Route<T>;
  label: string;
  ariaLabel?: string;
};

// The path from the root to this screen: links to the ancestors, then the current page. Navigation, so it never prints.
export function Breadcrumb<T extends string>({
  trail,
  children,
}: {
  trail: readonly Crumb<T>[];
  children: ReactNode;
}) {
  return (
    <nav aria-label="Migas de pan" className="print:hidden">
      <ol className="flex flex-wrap items-center gap-1 text-sm text-on-surface-variant">
        {trail.map((c) => (
          <li key={c.href} className="flex items-center gap-1">
            <Link href={c.href} aria-label={c.ariaLabel}>
              {c.label}
            </Link>
            <span aria-hidden="true">›</span>
          </li>
        ))}
        <li aria-current="page" className="min-w-0 break-words text-on-surface">
          {children}
        </li>
      </ol>
    </nav>
  );
}
