import { test } from "node:test";
import assert from "node:assert/strict";

import { parseMoney } from "./money";
import { evaluateReactivation } from "./goal-transitions";

const SAVED = parseMoney("500.00");

test("conservar saldo solo cambia la deadline: no toca el ledger", () => {
  const decision = evaluateReactivation(
    { newDeadline: "2027-01-01", keepBalance: true },
    { currentAmount: SAVED, isAchieved: false },
  );
  assert.deepEqual(decision.errors, []);
  assert.equal(decision.requiresConfirmation, false);
  assert.equal(decision.compensatingAmount, null);
  assert.equal(decision.newDeadline, "2027-01-01");
});

test("conservar saldo en una meta lograda tampoco exige confirmación (no se toca el saldo)", () => {
  const decision = evaluateReactivation(
    { newDeadline: "2027-01-01", keepBalance: true },
    { currentAmount: SAVED, isAchieved: true },
  );
  assert.equal(decision.requiresConfirmation, false);
  assert.equal(decision.compensatingAmount, null);
});

test("desde cero en una meta no lograda inserta el asiento compensatorio correcto", () => {
  const decision = evaluateReactivation(
    { newDeadline: "2027-01-01", keepBalance: false },
    { currentAmount: SAVED, isAchieved: false },
  );
  assert.deepEqual(decision.errors, []);
  assert.equal(decision.requiresConfirmation, false);
  assert.equal(decision.compensatingAmount, -SAVED);
});

test("desde cero en una meta lograda exige confirmación (restándole saldo)", () => {
  const decision = evaluateReactivation(
    { newDeadline: "2027-01-01", keepBalance: false },
    { currentAmount: SAVED, isAchieved: true },
  );
  assert.equal(decision.requiresConfirmation, true);
  assert.equal(decision.compensatingAmount, -SAVED);
});

test("desde cero con saldo ya en 0 no genera asiento (evita un monto 0 en el ledger)", () => {
  const decision = evaluateReactivation(
    { newDeadline: "2027-01-01", keepBalance: false },
    { currentAmount: 0n, isAchieved: false },
  );
  assert.equal(decision.compensatingAmount, null);
});

test("rechaza una newDeadline con formato inválido", () => {
  const decision = evaluateReactivation(
    { newDeadline: "31-12-2027", keepBalance: true },
    { currentAmount: SAVED, isAchieved: false },
  );
  assert.ok(decision.errors.some((e) => e.field === "newDeadline"));
});

test("rechaza una newDeadline ausente", () => {
  const decision = evaluateReactivation(
    { keepBalance: true },
    { currentAmount: SAVED, isAchieved: false },
  );
  assert.ok(decision.errors.some((e) => e.field === "newDeadline"));
});

test("rechaza un keepBalance ausente o no booleano", () => {
  const decision = evaluateReactivation(
    { newDeadline: "2027-01-01" },
    { currentAmount: SAVED, isAchieved: false },
  );
  assert.ok(decision.errors.some((e) => e.field === "keepBalance"));
});

test("acumula varios errores a la vez", () => {
  const decision = evaluateReactivation(
    { newDeadline: "no-es-fecha" },
    { currentAmount: SAVED, isAchieved: false },
  );
  assert.ok(decision.errors.some((e) => e.field === "newDeadline"));
  assert.ok(decision.errors.some((e) => e.field === "keepBalance"));
});
