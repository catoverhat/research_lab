"use client";

import { usePathname } from "next/navigation";
import { Button } from "@/shared/ui/button";
import { useRef, useState } from "react";
import {
  BoxIcon,
  CloseIcon,
  ContrastIcon,
  FolderIcon,
  LogoutIcon,
  MenuIcon,
  PersonIcon,
} from "./icons";
import { NavLink } from "./nav-link";
import { SignOutForm } from "./sign-out-form";
import { toggleTheme } from "./theme-toggle";

/**
 * The phone navigation (Stitch mobile design): a button that opens the sections, the account,
 * the light/dark switch and sign-out. It closes when a link is followed (also to the current
 * page), on navigation, when the focus moves to something outside it (it covers the page) and on
 * Escape, which gives the focus back to the button. Sign-out leaves the page by itself: closing
 * on that click would unmount its form before it is sent.
 * The sign-out action comes as a prop: shared cannot import from core.
 */
export function MobileMenu({ signOut }: { signOut: () => Promise<void> }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [shownFor, setShownFor] = useState(pathname);
  const button = useRef<HTMLButtonElement>(null);
  // A new page closes it (state adjusted while rendering, no effect).
  if (shownFor !== pathname) {
    setShownFor(pathname);
    setOpen(false);
  }

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: Escape closes the menu from any child with focus; the div is a container, not a control.
    <div
      className="sm:hidden"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpen(false);
          button.current?.focus();
        }
      }}
      onBlur={(e) => {
        // Only when the focus lands outside: Safari blurs to nothing on taps, before the click.
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))
          setOpen(false);
      }}
    >
      <Button
        ref={button}
        type="button"
        variant="secondary"
        className="px-3"
        aria-label="Menú"
        aria-expanded={open}
        aria-controls={open ? "menu-movil" : undefined}
        onClick={() => setOpen(!open)}
      >
        {open ? <CloseIcon /> : <MenuIcon />}
      </Button>
      {open && (
        // biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useKeyWithClickEvents: delegated click closes the menu when a menu link is followed; with the keyboard, Enter on a link fires its click.
        <div
          id="menu-movil"
          className="absolute inset-x-0 top-full z-20 border-b border-outline-variant bg-surface-container-low px-4 py-2"
          onClick={(e) => {
            if ((e.target as Element).closest("a")) setOpen(false);
          }}
        >
          <NavLink href="/" sections={["/projects/"]} className="menu-item">
            Proyectos <FolderIcon />
          </NavLink>
          <NavLink
            href="/products"
            sections={["/products/"]}
            className="menu-item"
          >
            Productos <BoxIcon />
          </NavLink>
          <hr className="my-2 border-outline-variant" />
          <NavLink href="/account" className="menu-item">
            Cuenta <PersonIcon />
          </NavLink>
          <button type="button" className="menu-item" onClick={toggleTheme}>
            Modo claro / oscuro <ContrastIcon />
          </button>
          <SignOutForm action={signOut}>
            <button type="submit" className="menu-item">
              Salir <LogoutIcon />
            </button>
          </SignOutForm>
        </div>
      )}
    </div>
  );
}
