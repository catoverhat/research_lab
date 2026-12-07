import { NotFoundMessage } from "@/shared/ui/not-found-message";

export const metadata = { title: "No encontrado" };

// Outside (app) there is no layout with <main>: unknown URLs land here.
export default function NotFound() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <NotFoundMessage />
    </main>
  );
}
