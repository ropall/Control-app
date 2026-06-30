import { test } from "node:test";
import assert from "node:assert/strict";

import { validateGoalCreation } from "./goal-validation";

const TODAY = "2026-06-29";

function fieldsWithError(
  input: Parameters<typeof validateGoalCreation>[0],
): string[] {
  return validateGoalCreation(input, TODAY).map((e) => e.field);
}

const VALID = {
  name: "Viaje a Japón",
  targetAmount: "5000.00",
  currency: "USD",
  deadline: "2026-12-31",
};

test("una entrada válida no produce errores", () => {
  assert.deepEqual(validateGoalCreation(VALID, TODAY), []);
});

test("rechaza nombre vacío", () => {
  assert.ok(fieldsWithError({ ...VALID, name: "   " }).includes("name"));
});

test("rechaza nombre de más de 80 caracteres", () => {
  assert.ok(fieldsWithError({ ...VALID, name: "x".repeat(81) }).includes("name"));
});

test("acepta nombre de exactamente 80 caracteres", () => {
  assert.ok(!fieldsWithError({ ...VALID, name: "x".repeat(80) }).includes("name"));
});

test("rechaza monto objetivo cero o negativo", () => {
  assert.ok(fieldsWithError({ ...VALID, targetAmount: "0" }).includes("targetAmount"));
  assert.ok(fieldsWithError({ ...VALID, targetAmount: "-10.00" }).includes("targetAmount"));
});

test("rechaza monto objetivo con formato inválido", () => {
  assert.ok(fieldsWithError({ ...VALID, targetAmount: "abc" }).includes("targetAmount"));
});

test("rechaza fecha límite ausente", () => {
  assert.ok(fieldsWithError({ ...VALID, deadline: undefined }).includes("deadline"));
});

test("rechaza fecha límite en el pasado", () => {
  assert.ok(fieldsWithError({ ...VALID, deadline: "2026-06-28" }).includes("deadline"));
});

test("rechaza fecha límite igual a hoy (debe ser futura al crear)", () => {
  assert.ok(fieldsWithError({ ...VALID, deadline: TODAY }).includes("deadline"));
});

test("rechaza moneda que no es ISO 4217", () => {
  assert.ok(fieldsWithError({ ...VALID, currency: "ZZZ" }).includes("currency"));
  assert.ok(fieldsWithError({ ...VALID, currency: "usd" }).includes("currency"));
});

test("acumula múltiples errores a la vez", () => {
  const fields = fieldsWithError({
    name: "",
    targetAmount: "0",
    currency: "ZZZ",
    deadline: "2020-01-01",
  });
  assert.deepEqual(fields.sort(), ["currency", "deadline", "name", "targetAmount"]);
});
