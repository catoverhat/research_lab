import type { Metadata } from "next";
import { Archivo, Commissioner, Spline_Sans_Mono } from "next/font/google";
import { cx } from "class-variance-authority";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Research Lab", template: "%s · Research Lab" },
};

// Self-hosted at build time: the browser never asks Google for them.
const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo" });
const commissioner = Commissioner({
  subsets: ["latin"],
  variable: "--font-commissioner",
});
const splineMono = Spline_Sans_Mono({
  subsets: ["latin"],
  variable: "--font-spline-mono",
});

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  // The light/dark choice (ThemeToggle); without one, the system decides (CSS light-dark()).
  const theme = (await cookies()).get("theme")?.value;
  const scheme = theme === "light" || theme === "dark" ? theme : undefined;
  return (
    <html
      lang="es-DO"
      className={cx(
        archivo.variable,
        commissioner.variable,
        splineMono.variable,
        scheme,
      )}
    >
      <body>{children}</body>
    </html>
  );
}
