import { test } from "node:test";
import assert from "node:assert/strict";

import { evaluateContribution } from "./contribution-policy";
import { parseMoney } from "./money";

const ACTIVE_GOAL = { currentAmount: parseMoney("100.00"), isDeleted: false };

function fields(
  ...args: Parameters<typeof evaluateContribution>
): string[] {
  return evaluateContribution(...args).errors.map((e) => e.field);
}

test("acepta un aporte positivo sobre una meta activa", () => {
  const decision = evaluateContribution({ amount: "50.00" }, ACTIVE_GOAL);
  assert.deepEqual(decision.errors, []);
  assert.equal(decision.requiresConfirmation, false);
  assert.equal(decision.amount, parseMoney("50.00"));
});

test("rechaza un aporte de monto cero", () => {
  const decision = evaluateContribution({ amount: "0" }, ACTIVE_GOAL);
  assert.ok(decision.errors.some((e) => e.field === "amount"));
  assert.equal(decision.amount, null);
});

test("rechaza un aporte con formato de monto inválido", () => {
  assert.ok(fields({ amount: "abc" }, ACTIVE_GOAL).includes("amount"));
});

test("rechaza un aporte cuyo monto no es string", () => {
  assert.ok(fields({ amount: 50 }, ACTIVE_GOAL).includes("amount"));
  assert.ok(fields({ amount: undefined }, ACTIVE_GOAL).includes("amount"));
});

test("rechaza un aporte sobre una meta eliminada", () => {
  assert.ok(
    fields({ amount: "50.00" }, { currentAmount: parseMoney("100.00"), isDeleted: true })
      .includes("goal"),
  );
});

test("acepta un aporte negativo que no deja el saldo por debajo de 0", () => {
  const decision = evaluateContribution({ amount: "-40.00" }, ACTIVE_GOAL);
  assert.deepEqual(decision.errors, []);
  assert.equal(decision.amount, parseMoney("-40.00"));
});

test("un aporte negativo exige confirmación (corrección/retiro)", () => {
  const decision = evaluateContribution({ amount: "-40.00" }, ACTIVE_GOAL);
  assert.equal(decision.requiresConfirmation, true);
});

test("acepta un aporte negativo que deja el saldo exactamente en 0 (piso inclusivo)", () => {
  const decision = evaluateContribution({ amount: "-100.00" }, ACTIVE_GOAL);
  assert.deepEqual(decision.errors, []);
  assert.equal(decision.amount, parseMoney("-100.00"));
  assert.equal(decision.requiresConfirmation, true);
});

test("rechaza un aporte negativo que dejaría el saldo por debajo de 0", () => {
  const decision = evaluateContribution({ amount: "-100.01" }, ACTIVE_GOAL);
  assert.ok(decision.errors.some((e) => e.field === "amount"));
  assert.equal(decision.amount, null);
  assert.equal(decision.requiresConfirmation, false);
});

test("un aporte positivo nunca exige confirmación", () => {
  const decision = evaluateContribution({ amount: "10.00" }, ACTIVE_GOAL);
  assert.equal(decision.requiresConfirmation, false);
});
