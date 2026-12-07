import { cn } from "@/shared/ui/cn";

// Shown at once on every navigation in (app): the layout reads no data. The blocks roughly match a page
// (title, then cards) so the layout does not jump when the page arrives.
const block = "rounded-md bg-surface-container motion-safe:animate-pulse";

export default function Loading() {
  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">Cargando…</span>
      <div aria-hidden="true" className={cn(block, "h-9 w-2/3 max-w-md")} />
      <div aria-hidden="true" className={cn(block, "h-32")} />
      <div aria-hidden="true" className={cn(block, "h-64")} />
    </div>
  );
}
