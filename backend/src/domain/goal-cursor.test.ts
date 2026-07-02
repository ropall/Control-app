import { test } from "node:test";
import assert from "node:assert/strict";

import { decodeGoalCursor, encodeGoalCursor } from "./goal-cursor";

test("codifica y decodifica un cursor sin perder datos", () => {
  const cursor = {
    completedAt: "2026-06-30T12:00:00.000Z",
    id: "8f14e45f-ceea-4b19-9c1a-000000000001",
  };
  const encoded = encodeGoalCursor(cursor);
  assert.deepEqual(decodeGoalCursor(encoded), cursor);
});

test("el cursor codificado es opaco (no es JSON plano)", () => {
  const encoded = encodeGoalCursor({ completedAt: "2026-01-01T00:00:00.000Z", id: "x" });
  assert.throws(() => JSON.parse(encoded));
});

test("rechaza base64 corrupto devolviendo null", () => {
  assert.equal(decodeGoalCursor("no-es-base64-válido-!!!"), null);
});

test("rechaza JSON válido pero con forma incorrecta", () => {
  const encoded = Buffer.from(JSON.stringify({ foo: "bar" }), "utf8").toString(
    "base64url",
  );
  assert.equal(decodeGoalCursor(encoded), null);
});

test("rechaza JSON válido con campos de tipo incorrecto", () => {
  const encoded = Buffer.from(
    JSON.stringify({ completedAt: 123, id: "abc" }),
    "utf8",
  ).toString("base64url");
  assert.equal(decodeGoalCursor(encoded), null);
});
