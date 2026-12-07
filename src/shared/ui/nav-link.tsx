"use client";

import type { Route } from "next";
import { Link } from "@/shared/ui/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Navigation link marked as current: "page" on its own page, "true" inside its section
 * (`sections` are path prefixes ending in "/", e.g. "/projects/").
 */
export function NavLink<T extends string>({
  href,
  sections = [],
  className = "nav-link",
  children,
}: {
  href: Route<T>;
  sections?: string[];
  className?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const current =
    pathname === href
      ? "page"
      : sections.some((s) => pathname.startsWith(s))
        ? "true"
        : undefined;
  return (
    <Link href={href} aria-current={current} className={className}>
      {children}
    </Link>
  );
}
