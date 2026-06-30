import { test } from "node:test";
import assert from "node:assert/strict";

import { formatMoney, parseMoney } from "./money";

test("parseMoney conserva precisión decimal exacta", () => {
  assert.equal(parseMoney("1234.56"), 123456n);
  assert.equal(parseMoney("0.10"), 10n);
  assert.equal(parseMoney("0.07"), 7n);
});

test("parseMoney acepta enteros y un solo decimal", () => {
  assert.equal(parseMoney("100"), 10000n);
  assert.equal(parseMoney("3.5"), 350n);
});

test("parseMoney acepta montos negativos (asientos compensatorios)", () => {
  assert.equal(parseMoney("-50.00"), -5000n);
});

test("parseMoney rechaza formatos inválidos", () => {
  assert.throws(() => parseMoney("1.234"));
  assert.throws(() => parseMoney("abc"));
  assert.throws(() => parseMoney(""));
  assert.throws(() => parseMoney("1,5"));
});

test("formatMoney serializa a string con dos decimales", () => {
  assert.equal(formatMoney(123456n), "1234.56");
  assert.equal(formatMoney(10n), "0.10");
  assert.equal(formatMoney(0n), "0.00");
  assert.equal(formatMoney(-5000n), "-50.00");
});

test("parseMoney y formatMoney son inversos sin error de flotante", () => {
  // 0.1 + 0.2 famoso por romper en floats; aquí es exacto.
  const sum = parseMoney("0.10") + parseMoney("0.20");
  assert.equal(formatMoney(sum), "0.30");
});
