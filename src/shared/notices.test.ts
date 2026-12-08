import assert from "node:assert/strict";
import { test } from "node:test";
import { noticeText, noticeQuery } from "./notices.ts";

test("a valid key gives its text; anything else gives undefined", () => {
  assert.equal(noticeText("producto-creado"), "Producto creado.");
  assert.equal(noticeText("version-borrada"), "Versión borrada.");
  assert.equal(noticeText("proyecto-borrado"), "Proyecto borrado.");
  for (const key of ["__proto__", "constructor", "toString", "nope", "", null])
    assert.equal(noticeText(key), undefined, String(key));
});

test("the query carries the key, never the text", () => {
  assert.equal(noticeQuery("producto-borrado"), "?aviso=producto-borrado");
});
