// Sensory evaluation: one evaluator scores several attributes of one run, each on its scale
// (docs/scales.md). The database checks each scale's range; this file says what the points mean.

import { num, signed } from "@/shared/format";
import { texts } from "@/shared/ui/field-messages";

export type Scale = "hedonic" | "jar";

/**
 * Every point with its word, in the order offered: the evaluator chooses words, not numbers.
 * hedonic: liking, the 9-point hedonic scale. jar: adjustment, "justo como me gusta".
 */
export const scalePoints: Record<
  Scale,
  readonly (readonly [number, string])[]
> = {
  hedonic: [
    [9, "Me gusta muchísimo"],
    [8, "Me gusta mucho"],
    [7, "Me gusta moderadamente"],
    [6, "Me gusta ligeramente"],
    [5, "Ni me gusta ni me disgusta"],
    [4, "Me disgusta ligeramente"],
    [3, "Me disgusta moderadamente"],
    [2, "Me disgusta mucho"],
    [1, "Me disgusta muchísimo"],
  ],
  jar: [
    [-2, "Le falta mucho"],
    [-1, "Le falta un poco"],
    [0, "Justo como me gusta"],
    [1, "Se pasa un poco"],
    [2, "Se pasa mucho"],
  ],
};

/** Lowest and highest point, and the neutral one (neither liked nor disliked / just right). */
export const scaleRange: Record<
  Scale,
  { min: number; max: number; center: number }
> = {
  hedonic: { min: 1, max: 9, center: 5 },
  jar: { min: -2, max: 2, center: 0 },
};

export const scaleName: Record<Scale, string> = {
  hedonic: "Agrado",
  jar: "Ajuste",
};

/** What the evaluator is asked for adjustment: words only, no numbers and no hint of a right answer. */
export const jarPrompt =
  "Para cada atributo, elige si le falta, está justo o se pasa, frente a como te gusta. Los que añadas se puntúan igual (ej.: sal, picante, cocción).";

/** How to read the scores of each scale in the results. */
export const scaleNote: Record<Scale, string> = {
  hedonic:
    "Escala hedónica: 1 = me disgusta muchísimo, 5 = ni me gusta ni me disgusta, 9 = me gusta muchísimo. Más alto es mejor.",
  jar: "Escala JAR: −2 = le falta mucho, 0 = justo como me gusta, +2 = se pasa mucho. Lo mejor es 0; el signo dice qué corregir.",
};

/** A score as read on its scale: JAR keeps its sign ("+1"), liking is a plain number. */
export const scoreText = (
  scale: Scale,
  value: number | null | undefined,
  digits = 1,
) => (scale === "jar" ? signed(value, digits) : num(value, digits));

type Attribute = { scale: Scale; what?: string; low?: string; high?: string };

/**
 * What each default attribute asks, so every evaluator scores the same thing (glossary).
 * JAR attributes say what "le falta" and "se pasa" mean for them. "overall" is the overall score.
 */
export const attributeScales: Record<string, Attribute> = {
  overall: { scale: "hedonic", what: "Cuánto gusta en conjunto." },
  apariencia: { scale: "hedonic", what: "Cuánto gusta cómo se ve." },
  sabor: {
    scale: "jar",
    what: "La fuerza del sabor, frente a como te gusta.",
    low: "sabe a poco",
    high: "demasiado fuerte",
  },
  aroma: { scale: "jar", low: "casi no huele", high: "demasiado aroma" },
  dulzor: { scale: "jar", low: "poco dulce", high: "demasiado dulce" },
  amargor: { scale: "jar", low: "poco amargo", high: "demasiado amargo" },
  espesor: {
    scale: "jar",
    what: "Qué tan espeso se siente al probarlo.",
    low: "muy líquido",
    high: "demasiado espeso",
  },
};

/** Attributes offered by default; projects add their own. */
export const defaultAttributes = Object.keys(attributeScales);

/** The scale an attribute is scored on; one a project adds is adjustment (JAR). */
export const scaleOf = (attribute: string): Scale =>
  attributeScales[attribute]?.scale ?? "jar";

export const isLiking = (attribute: string) => scaleOf(attribute) === "hedonic";

/** What the attribute asks and, for JAR, what each side means for it. */
export const scaleHint = (attribute: string) => {
  const a = attributeScales[attribute];
  if (!a) return "Frente a como te gusta.";
  const sides =
    a.low && a.high ? `Le falta: ${a.low} · se pasa: ${a.high}.` : undefined;
  return [a.what, sides].filter(Boolean).join(" ");
};

/** Display name: "overall" is "Global"; others start with a capital ("dulzor" -> "Dulzor"). */
export const attributeLabel = (attribute: string) =>
  attribute === "overall"
    ? "Global"
    : attribute.charAt(0).toLocaleUpperCase("es") + attribute.slice(1);

/** Display order: the overall score first, then liking, then adjustment, each alphabetically. */
export const byAttribute = (a: string, b: string) =>
  Number(b === "overall") - Number(a === "overall") ||
  Number(isLiking(b)) - Number(isLiking(a)) ||
  a.localeCompare(b, "es");

/** Stored attribute key: lower case, trimmed; "global" means the overall score. */
export const attributeKey = (name: string) => {
  const key = name.trim().toLowerCase();
  return key === "global" ? "overall" : key;
};

/** A text field from outside input; a file or a missing field reads as empty. */
const textField = (formData: FormData, name: string) => {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
};

/** Score fields of extras that have a name but no answer: they would be dropped in silence. */
const unansweredExtras = (formData: FormData) =>
  [...formData.keys()]
    .filter(
      (field) =>
        field.startsWith("extra_attribute_") &&
        textField(formData, field).trim(),
    )
    .map((field) => `extra_score_${field.slice("extra_attribute_".length)}`)
    .filter((scoreField) => !textField(formData, scoreField).trim());

export type EvaluationInput = {
  evaluator: string;
  comment: string | null;
  scores: { attribute: string; scale: Scale; score: number }[];
};

/**
 * Reads the evaluation form: `score__<attribute>` for listed attributes and
 * `extra_attribute_<n>` + `extra_score_<n>` for new ones, which are always adjustment (JAR).
 * Blank means not scored. Each score must be a point of its scale.
 */
export function parseEvaluation(
  formData: FormData,
):
  | { data: EvaluationInput; fieldErrors: undefined }
  | { data: undefined; fieldErrors: Record<string, string[]> } {
  const fieldErrors: Record<string, string[]> = {};
  const evaluator = textField(formData, "evaluator").trim();
  if (!evaluator) fieldErrors.evaluator = [texts.required];
  const comment = textField(formData, "comment").trim() || null;

  const scores = new Map<string, { scale: Scale; score: number }>();
  for (const [field, raw] of formData.entries()) {
    if (typeof raw !== "string" || raw.trim() === "") continue;
    let attribute: string;
    if (field.startsWith("score__")) {
      attribute = attributeKey(field.slice("score__".length));
      if (!attribute) {
        fieldErrors[field] = ["Atributo sin nombre"];
        continue;
      }
    } else if (field.startsWith("extra_score_")) {
      const nameField = `extra_attribute_${field.slice("extra_score_".length)}`;
      attribute = attributeKey(textField(formData, nameField));
      if (!attribute) {
        fieldErrors[nameField] = ["Pon nombre al atributo"];
        continue;
      }
      // Extras are scored as adjustment; a liking attribute is scored above, on its own scale.
      if (isLiking(attribute)) {
        fieldErrors[nameField] = ["Es de agrado: puntúalo arriba"];
        continue;
      }
    } else continue;

    const scale = scaleOf(attribute);
    const score = Number(raw);
    if (!scalePoints[scale].some(([point]) => point === score))
      fieldErrors[field] = ["Elige una de las opciones"];
    else if (scores.has(attribute)) fieldErrors[field] = ["Atributo repetido"];
    else scores.set(attribute, { scale, score });
  }
  for (const field of unansweredExtras(formData))
    fieldErrors[field] = ["Elige un ajuste o borra el nombre"];
  if (Object.keys(fieldErrors).length === 0 && scores.size === 0)
    fieldErrors.evaluator = ["Pon al menos una nota"];

  return Object.keys(fieldErrors).length
    ? { data: undefined, fieldErrors }
    : {
        data: {
          evaluator,
          comment,
          scores: [...scores].map(([attribute, s]) => ({ attribute, ...s })),
        },
        fieldErrors: undefined,
      };
}
