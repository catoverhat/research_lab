import { Link } from "@/shared/ui/link";
import { cn } from "@/shared/ui/cn";
import { buttonVariants } from "@/shared/ui/button";
import { type ReactNode, Suspense } from "react";
import { signOut } from "@/core/auth/actions";
import { FlaskIcon } from "@/shared/ui/icons";
import { MobileMenu } from "@/shared/ui/mobile-menu";
import { NavLink } from "@/shared/ui/nav-link";
import { RedirectNotice } from "@/shared/ui/redirect-notice";
import { ToastProvider } from "@/shared/ui/toast";
import { SignOutForm } from "@/shared/ui/sign-out-form";
import { UnsavedChangesProvider } from "@/shared/ui/unsaved-changes";
import { ThemeToggle } from "@/shared/ui/theme-toggle";

// Navigation only: each page checks the session itself (layouts don't re-run on navigation).
// From 640px the sections are in the bar; on a phone they open from the menu button.
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <UnsavedChangesProvider>
        <a
          href="#main"
          className={cn(
            buttonVariants(),
            "sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-30 print:hidden",
          )}
        >
          Saltar al contenido
        </a>
        <header className="relative border-b border-outline-variant bg-surface-container-lowest print:hidden">
          <nav
            aria-label="Principal"
            className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2 sm:px-6"
          >
            <Link
              href="/"
              className="mr-2 inline-flex items-center gap-2 font-display text-lg font-semibold text-on-surface no-underline hover:no-underline"
            >
              <span className="text-primary">
                <FlaskIcon />
              </span>
              Research Lab
            </Link>
            <div className="hidden gap-1 sm:flex">
              <NavLink href="/" sections={["/projects/"]}>
                Proyectos
              </NavLink>
              <NavLink href="/products" sections={["/products/"]}>
                Productos
              </NavLink>
            </div>
            <div className="ml-auto flex items-center gap-1">
              <ThemeToggle />
              <div className="hidden items-center gap-1 sm:flex">
                <NavLink href="/account">Cuenta</NavLink>
                <SignOutForm action={signOut}>
                  <button type="submit" className="nav-link cursor-pointer">
                    Salir
                  </button>
                </SignOutForm>
              </div>
              <MobileMenu signOut={signOut} />
            </div>
          </nav>
        </header>
        {/* Success of an action that redirected here (created, deleted). */}
        <Suspense>
          <RedirectNotice />
        </Suspense>
        {/* tabIndex -1: the skip link moves the keyboard focus here, not only the scroll. */}
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto max-w-6xl space-y-6 px-4 py-6 outline-none sm:px-6"
        >
          {children}
        </main>
      </UnsavedChangesProvider>
    </ToastProvider>
  );
}
