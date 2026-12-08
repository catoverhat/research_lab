import assert from "node:assert/strict";
import { test } from "node:test";
import {
  type ControlFacts,
  type Flags,
  mustBePositive,
  nativeMessage,
} from "./field-messages.ts";

const control = (over: Partial<ControlFacts> = {}): ControlFacts => ({
  tagName: "INPUT",
  type: "text",
  min: null,
  max: null,
  step: null,
  minlength: null,
  maxlength: null,
  ...over,
});
const only = (flag: keyof Flags): Flags => ({
  valueMissing: false,
  badInput: false,
  typeMismatch: false,
  rangeUnderflow: false,
  rangeOverflow: false,
  stepMismatch: false,
  tooShort: false,
  tooLong: false,
  patternMismatch: false,
  customError: false,
  [flag]: true,
});

test("an empty field says what to fill in, by kind of control", () => {
  const empty = only("valueMissing");
  assert.equal(nativeMessage(control(), empty, ""), "Rellena este campo.");
  assert.equal(
    nativeMessage(
      control({ tagName: "TEXTAREA", type: "textarea" }),
      empty,
      "",
    ),
    "Rellena este campo.",
  );
  assert.equal(
    nativeMessage(control({ type: "number" }), empty, ""),
    "Escribe un número.",
  );
  assert.equal(
    nativeMessage(control({ type: "date" }), empty, ""),
    "Elige una fecha.",
  );
  assert.equal(
    nativeMessage(
      control({ tagName: "SELECT", type: "select-one" }),
      empty,
      "",
    ),
    "Elige una opción.",
  );
});

test("a number below the minimum", () => {
  const under = only("rangeUnderflow");
  assert.equal(
    nativeMessage(control({ min: "0" }), under, ""),
    "Escribe 0 o más.",
  );
  assert.equal(
    nativeMessage(control({ min: "5" }), under, ""),
    "Escribe 5 o más.",
  );
});

test("a number above the maximum, off its step, or not a number", () => {
  assert.equal(
    nativeMessage(control({ max: "10" }), only("rangeOverflow"), ""),
    "Escribe 10 o menos.",
  );
  const step = only("stepMismatch");
  assert.equal(
    nativeMessage(control({ step: "0.01" }), step, ""),
    "Usa como mucho 2 decimales.",
  );
  assert.equal(
    nativeMessage(control({ step: "0.1" }), step, ""),
    "Usa como mucho 1 decimal.",
  );
  assert.equal(
    nativeMessage(control({ step: "0.25" }), step, ""),
    "Escribe un múltiplo de 0.25.",
  );
  assert.equal(
    nativeMessage(control({ step: "1" }), step, ""),
    "Escribe un número entero.",
  );
  const bad = only("badInput");
  assert.equal(
    nativeMessage(control({ type: "number" }), bad, ""),
    "Escribe solo un número.",
  );
  assert.equal(
    nativeMessage(control({ type: "date" }), bad, ""),
    "Escribe una fecha completa.",
  );
});

test("text too long, too short, in the wrong format or an invalid email", () => {
  assert.equal(
    nativeMessage(control({ maxlength: "80" }), only("tooLong"), ""),
    "Usa 80 caracteres o menos.",
  );
  assert.equal(
    nativeMessage(control({ minlength: "3" }), only("tooShort"), ""),
    "Usa al menos 3 caracteres.",
  );
  assert.equal(
    nativeMessage(control(), only("patternMismatch"), ""),
    "Revisa el formato.",
  );
  assert.equal(
    nativeMessage(control({ type: "email" }), only("typeMismatch"), ""),
    "Escribe el email con el formato nombre@ejemplo.com.",
  );
});

test("a custom error keeps its own message; no control, no message", () => {
  assert.equal(
    nativeMessage(
      control(),
      only("customError"),
      "Escribe un número mayor que 0.",
    ),
    "Escribe un número mayor que 0.",
  );
  assert.equal(nativeMessage(null, only("valueMissing"), ""), undefined);
});

test("mustBePositive: empty is left to required; 0 and negatives fail", () => {
  assert.equal(mustBePositive(""), null);
  assert.equal(mustBePositive("2"), null);
  assert.equal(mustBePositive("0"), "Escribe un número mayor que 0.");
  assert.equal(mustBePositive("-3"), "Escribe un número mayor que 0.");
});
