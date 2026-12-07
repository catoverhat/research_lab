import { date } from "@/shared/format";
import { questionStatus } from "./schema.ts";

/** The questions with the chosen status (all if none), and how many there are in each status. */
export function listQuestions<T extends { status: string | null }>(
  rows: T[],
  estado: string | undefined,
) {
  return {
    shown: estado ? rows.filter((r) => r.status === estado) : rows,
    counts: Object.fromEntries(
      Object.keys(questionStatus).map((s) => [
        s,
        rows.filter((r) => r.status === s).length,
      ]),
    ) as Record<keyof typeof questionStatus, number>,
  };
}

/** The question before this one and the next open one after it, in the project's order. */
export function neighbours<
  T extends { position: number; status: string | null },
>(rows: T[], position: number) {
  return {
    previous: rows.findLast((r) => r.position < position),
    nextOpen: rows.find((r) => r.position > position && r.status === "open"),
  };
}

/** What to do next with a question, by status; null when nothing is left (a review date is the only thing left). */
export function nextStep(status: string | null, reviewOn: string | null) {
  switch (status) {
    case "open":
      return "Siguiente paso: registra la decisión.";
    case "decided":
      return "Siguiente paso: registra dónde se aplicó.";
    case "applied":
      return "Siguiente paso: comprueba el resultado.";
    default:
      return reviewOn ? `Siguiente paso: revisar el ${date(reviewOn)}.` : null;
  }
}

/** A review date that has passed (ISO dates compare as text). */
export const overdue = (reviewOn: string | null, today: string) =>
  reviewOn !== null && reviewOn < today;
