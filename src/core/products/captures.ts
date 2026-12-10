// Product captures as the app shows them (docs/product-capture.md): the state of each one, the
// Capturas list filter and the notice on Productos. The rules of the states live in the base
// (guard_capture_status); this only reads them.
import { z } from "zod";
import { oneOf } from "@/shared/forms";

/** How a capture reads: its stored status, or «incomplete» when an upload never finished. */
export const captureState = {
  uploading: "Subiendo",
  incomplete: "Incompleta",
  pending: "Pendiente",
  needs_review: "Por revisar",
  processed: "Procesada",
  discarded: "Descartada",
};
type CaptureState = keyof typeof captureState;

// An upload takes seconds: one still going after an hour did not finish.
const STALE_MS = 60 * 60 * 1000;

type CaptureRow = { status: string; created_at: string };

export function stateOf(row: CaptureRow, now: number): CaptureState {
  if (row.status === "uploading")
    return now - Date.parse(row.created_at) > STALE_MS
      ? "incomplete"
      : "uploading";
  return row.status as CaptureState;
}

/** «Producto 13», or the name it was given. */
export const captureName = (row: { name: string | null; number: number }) =>
  row.name ?? `Producto ${row.number}`;

/** The filters of the Capturas list, in the URL (`?estado=pendientes`); none is «Todas». */
export const captureFilter = {
  pendientes: "Pendientes",
  incompletas: "Incompletas",
  revisar: "Por revisar",
  procesadas: "Procesadas",
  descartadas: "Descartadas",
};
type CaptureFilter = keyof typeof captureFilter;
const filterState: Record<CaptureFilter, CaptureState> = {
  pendientes: "pending",
  incompletas: "incomplete",
  revisar: "needs_review",
  procesadas: "processed",
  descartadas: "discarded",
};

/** The list options in the URL. An unknown value is ignored, as if there were none. */
export const captureFilters = z.object({
  estado: oneOf(captureFilter).optional().catch(undefined),
});

export function listCaptures<T extends CaptureRow>(
  rows: T[],
  estado: CaptureFilter | undefined,
  now: number,
) {
  const all = rows.map((row) => ({ ...row, state: stateOf(row, now) }));
  return {
    counts: Object.fromEntries(
      Object.entries(filterState).map(([f, state]) => [
        f,
        all.filter((r) => r.state === state).length,
      ]),
    ) as Record<CaptureFilter, number>,
    shown: estado ? all.filter((r) => r.state === filterState[estado]) : all,
  };
}

/**
 * The parts of «3 pendientes · 1 incompleta · 1 por revisar», or null when nothing waits. `warning`
 * marks an incomplete upload: it needs the person, so it stands out.
 */
export function captureNotice(rows: CaptureRow[], now: number) {
  const states = rows.map((row) => stateOf(row, now));
  const count = (state: CaptureState) =>
    states.filter((s) => s === state).length;
  const pending = count("pending");
  const incomplete = count("incomplete");
  const review = count("needs_review");
  const parts = [
    pending > 0 && {
      text: `${pending} ${pending === 1 ? "pendiente" : "pendientes"}`,
      warning: false,
    },
    incomplete > 0 && {
      text: `${incomplete} ${incomplete === 1 ? "incompleta" : "incompletas"}`,
      warning: true,
    },
    // These wait for the person, not the agent.
    review > 0 && { text: `${review} por revisar`, warning: false },
  ].filter((p) => p !== false);
  return parts.length > 0 ? parts : null;
}
