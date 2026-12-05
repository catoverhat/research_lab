import assert from "node:assert/strict";
import { test } from "node:test";
import {
  attributeKey,
  attributeLabel,
  byAttribute,
  isLiking,
  parseEvaluation,
  scaleHint,
  scaleOf,
  scoreText,
} from "./sensory.ts";

const form = (entries: [string, string][]) => {
  const fd = new FormData();
  for (const [k, v] of entries) fd.append(k, v);
  return fd;
};

test("reads listed and extra attributes, each with its scale; blank is not scored", () => {
  const { data } = parseEvaluation(
    form([
      ["evaluator", " Ana "],
      ["score__overall", "8"],
      ["score__dulzor", ""],
      ["score__amargor", "-1"],
      ["extra_attribute_1", " Sal "],
      ["extra_score_1", "0"],
      ["extra_attribute_2", ""],
      ["extra_score_2", ""],
      ["comment", "  "],
    ]),
  );
  assert.deepEqual(data, {
    evaluator: "Ana",
    comment: null,
    scores: [
      { attribute: "overall", scale: "hedonic", score: 8 },
      { attribute: "amargor", scale: "jar", score: -1 },
      { attribute: "sal", scale: "jar", score: 0 },
    ],
  });
});

test("each score must be a point of its scale", () => {
  const errors = (entries: [string, string][]) =>
    parseEvaluation(form([["evaluator", "Ana"], ...entries])).fieldErrors;
  // Hedonic: 1 to 9. JAR: -2 to +2. No half points (each point is a word).
  assert.deepEqual(errors([["score__overall", "0"]]), {
    score__overall: ["Elige una de las opciones"],
  });
  assert.deepEqual(errors([["score__overall", "10"]]), {
    score__overall: ["Elige una de las opciones"],
  });
  assert.deepEqual(errors([["score__overall", "7.5"]]), {
    score__overall: ["Elige una de las opciones"],
  });
  assert.deepEqual(errors([["score__dulzor", "3"]]), {
    score__dulzor: ["Elige una de las opciones"],
  });
  assert.deepEqual(errors([["score__dulzor", "abc"]]), {
    score__dulzor: ["Elige una de las opciones"],
  });
  assert.equal(
    errors([
      ["score__overall", "1"],
      ["score__dulzor", "-2"],
    ]),
    undefined,
  );
});

test("rejects unnamed extras, liking extras, repeats and empty evaluations", () => {
  const errors = (entries: [string, string][]) =>
    parseEvaluation(form([["evaluator", "Ana"], ...entries])).fieldErrors;
  assert.deepEqual(errors([["extra_score_1", "1"]]), {
    extra_attribute_1: ["Pon nombre al atributo"],
  });
  // An extra is scored as adjustment: "Global" is liking and is scored above.
  assert.deepEqual(
    errors([
      ["extra_attribute_1", "Global"],
      ["extra_score_1", "1"],
    ]),
    {
      extra_attribute_1: ["Es de agrado: puntúalo arriba"],
    },
  );
  assert.deepEqual(
    errors([
      ["score__dulzor", "1"],
      ["extra_attribute_1", "Dulzor"],
      ["extra_score_1", "0"],
    ]),
    {
      extra_score_1: ["Atributo repetido"],
    },
  );
  assert.deepEqual(
    errors([
      ["score__overall", "7"],
      ["extra_attribute_1", "Sal"],
      ["extra_score_1", ""],
    ]),
    {
      extra_score_1: ["Elige un ajuste o borra el nombre"],
    },
  );
  assert.deepEqual(errors([]), { evaluator: ["Pon al menos una nota"] });
  // Listed attributes are normalized like the extras, and a nameless one is rejected.
  assert.deepEqual(
    parseEvaluation(
      form([
        ["evaluator", "Ana"],
        ["score__Sabor", "1"],
      ]),
    ).data?.scores,
    [{ attribute: "sabor", scale: "jar", score: 1 }],
  );
  assert.deepEqual(errors([["score__ ", "1"]]), {
    "score__ ": ["Atributo sin nombre"],
  });
  assert.ok(
    parseEvaluation(form([["score__overall", "7"]])).fieldErrors?.evaluator,
  );
});

test("overall is the global score", () => {
  assert.equal(attributeKey(" GLOBAL "), "overall");
  assert.equal(attributeLabel("overall"), "Global");
  assert.equal(attributeLabel("amargor"), "Amargor");
});

test("liking is hedonic; the rest, and what a project adds, is adjustment (JAR)", () => {
  assert.equal(scaleOf("overall"), "hedonic");
  assert.equal(isLiking("apariencia"), true);
  assert.equal(scaleOf("dulzor"), "jar");
  assert.equal(scaleOf("acidez"), "jar");
  assert.equal(
    scaleHint("dulzor"),
    "Le falta: poco dulce · se pasa: demasiado dulce.",
  );
  assert.equal(scaleHint("overall"), "Cuánto gusta en conjunto.");
  assert.equal(scaleHint("acidez"), "Frente a como te gusta.");
});

test("scores read on their scale, and the overall score leads, then liking, then adjustment", () => {
  assert.equal(scoreText("jar", 1), "+1");
  assert.equal(scoreText("jar", -0.5), "−0.5");
  assert.equal(scoreText("jar", 0), "0");
  assert.equal(scoreText("hedonic", 7.25), "7.3");
  assert.deepEqual(
    ["dulzor", "apariencia", "overall", "amargor"].sort(byAttribute),
    ["overall", "apariencia", "amargor", "dulzor"],
  );
});
