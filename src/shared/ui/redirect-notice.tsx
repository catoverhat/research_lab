"use client";
// The success notice of a page an action redirected to (`?aviso=<key>`, see shared/notices.ts).
// - It is read from the URL while rendering, not in an effect: it is in the first paint (server
//   included), so nothing below it jumps when the page hydrates (Next, useSearchParams: the component
//   sits under a Suspense).
// - An effect then takes the parameter out of the URL with the native History API, which Next's
//   guide (linking and navigating) integrates with useSearchParams: reloading does not repeat it. The
//   text is kept for as long as the person stays on that page.
// - It belongs to the page it arrived on: going to another one forgets it, and coming back does not
//   show it again. «Cerrar» hides it, so after other saves on the page it is not stale news.
// - The container is a polite live region that is always in the page, so a screen reader announces
//   the text when it arrives. aria-live and not role="status" so a list's own status stays the only one.
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { noticeText } from "@/shared/notices";
import { Button } from "@/shared/ui/button";

export function RedirectNotice() {
  const fromUrl = noticeText(useSearchParams().get("aviso"));
  const pathname = usePathname();
  const [kept, setKept] = useState<{ path: string; text: string } | null>(null);
  // Another page: forget it (state adjusted while rendering, no effect).
  if (kept && kept.path !== pathname) setKept(null);
  const text = fromUrl ?? (kept?.path === pathname ? kept.text : null);

  useEffect(() => {
    if (!fromUrl) return;
    setKept({ path: pathname, text: fromUrl });
    const url = new URL(window.location.href);
    url.searchParams.delete("aviso");
    window.history.replaceState(null, "", url);
  }, [fromUrl, pathname]);

  return (
    <div
      aria-live="polite"
      className="mx-auto max-w-6xl px-4 sm:px-6 print:hidden"
    >
      {text && (
        <p
          data-slot="notice"
          className="notice mt-6 flex items-center justify-between gap-3 border-success bg-success-container text-on-success-container"
        >
          {text}
          <Button
            type="button"
            variant="secondary"
            aria-label={`Cerrar: ${text}`}
            onClick={() => setKept(null)}
          >
            Cerrar
          </Button>
        </p>
      )}
    </div>
  );
}
