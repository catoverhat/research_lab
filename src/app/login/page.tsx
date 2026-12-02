import { LoginForm } from "@/core/auth/login-form";
import { FlaskIcon } from "@/shared/ui/icons";
import { ThemeToggle } from "@/shared/ui/theme-toggle";

export const metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <main className="mx-auto max-w-md space-y-6 px-4 py-16">
      <div className="flex items-center justify-between">
        <p className="inline-flex items-center gap-2 font-display text-xl font-semibold">
          <span className="text-primary">
            <FlaskIcon />
          </span>
          Research Lab
        </p>
        <ThemeToggle />
      </div>
      <div className="space-y-1">
        <h1>Entrar</h1>
        <p className="muted">Acceso privado. No hay registro público.</p>
      </div>
      <LoginForm siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""} />
    </main>
  );
}
