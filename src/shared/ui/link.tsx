"use client";

import type { Route } from "next";
import NextLink, { type LinkProps, useLinkStatus } from "next/link";
import { useRouter } from "next/navigation";
import { useUnsavedChanges } from "@/shared/ui/unsaved-changes";

/**
 * The app's only link (Biome forbids importing next/link elsewhere): `next/link` that, with unsaved
 * changes in a form, cancels the navigation and asks first (Next, «Blocking navigation»).
 */
export function Link<T extends string>({
  href,
  replace,
  scroll,
  onNavigate,
  ...props
}: Omit<LinkProps<T>, "href"> & { href: Route<T> }) {
  const router = useRouter();
  const guard = useUnsavedChanges();
  return (
    <NextLink
      {...props}
      href={href}
      replace={replace}
      scroll={scroll}
      onNavigate={(event) => {
        onNavigate?.(event);
        if (!guard.isDirty()) return;
        // Another # on the same page leaves nothing behind: no question.
        const to = new URL(href, window.location.href);
        if (
          to.pathname === window.location.pathname &&
          to.search === window.location.search
        )
          return;
        event.preventDefault();
        // What the link asked for survives the question: replace and scroll.
        guard.ask(() =>
          replace
            ? router.replace(href, { scroll })
            : router.push(href, { scroll }),
        );
      }}
    />
  );
}

// Re-exported here because Biome forbids importing next/link anywhere else.
export { useLinkStatus };
