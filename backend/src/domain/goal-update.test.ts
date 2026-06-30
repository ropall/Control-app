import { test } from "node:test";
import assert from "node:assert/strict";

import { parseMoney } from "./money";
import { evaluateGoalUpdate } from "./goal-update";

const TODAY = "2026-06-30";
// Saldo ya ahorrado en la meta (1.000,00) para las reglas dependientes de datos.
const SAVED = parseMoney("1000.00");

function fields(
  input: Parameters<typeof evaluateGoalUpdate>[0],
): string[] {
  return evaluateGoalUpdate(input, SAVED, TODAY).errors.map((e) => e.field);
}

test("renombrar es un cambio menor: válido y sin confirmación", () => {
  const decision = evaluateGoalUpdate({ name: "Nuevo nombre" }, SAVED, TODAY);
  assert.deepEqual(decision.errors, []);
  assert.equal(decision.requiresConfirmation, false);
});

test("subir el objetivo no exige confirmación", () => {
  const decision = evaluateGoalUpdate(
    { targetAmount: "2000.00" },
    SAVED,
    TODAY,
  );
  assert.deepEqual(decision.errors, []);
  assert.equal(decision.requiresConfirmation, false);
});

test("reducir el objetivo por debajo del ahorrado exige confirmación", () => {
  const decision = evaluateGoalUpdate({ targetAmount: "999.99" }, SAVED, TODAY);
  assert.deepEqual(decision.errors, []);
  assert.equal(decision.requiresConfirmation, true);
});

test("objetivo igual al ahorrado no exige confirmación (no está por debajo)", () => {
  const decision = evaluateGoalUpdate(
    { targetAmount: "1000.00" },
    SAVED,
    TODAY,
  );
  assert.deepEqual(decision.errors, []);
  assert.equal(decision.requiresConfirmation, false);
});

test("intentar cambiar la moneda es rechazado", () => {
  assert.ok(fields({ currency: "EUR" }).includes("currency"));
});

test("rechaza un nombre inválido al editar", () => {
  assert.ok(fields({ name: "   " }).includes("name"));
});

test("rechaza un monto objetivo con formato inválido al editar", () => {
  assert.ok(fields({ targetAmount: "abc" }).includes("targetAmount"));
});

test("rechaza un monto objetivo cero o negativo al editar", () => {
  assert.ok(fields({ targetAmount: "0" }).includes("targetAmount"));
});

test("mover la fecha al futuro es un cambio menor: sin error ni aviso", () => {
  const decision = evaluateGoalUpdate(
    { deadline: "2027-01-01" },
    SAVED,
    TODAY,
  );
  assert.deepEqual(decision.errors, []);
  assert.deepEqual(decision.warnings, []);
  assert.equal(decision.requiresConfirmation, false);
});

test("mover la fecha al pasado se permite con aviso, sin error", () => {
  const decision = evaluateGoalUpdate(
    { deadline: "2020-01-01" },
    SAVED,
    TODAY,
  );
  assert.deepEqual(decision.errors, []);
  assert.ok(decision.warnings.some((w) => w.field === "deadline"));
});

test("rechaza una fecha con formato inválido al editar", () => {
  assert.ok(fields({ deadline: "31-12-2027" }).includes("deadline"));
});

test("una edición sin ningún campo es rechazada", () => {
  assert.ok(fields({}).includes("goal"));
});

test("acumula varios errores a la vez", () => {
  const errs = fields({ name: "", currency: "USD", targetAmount: "-1" });
  assert.ok(errs.includes("name"));
  assert.ok(errs.includes("currency"));
  assert.ok(errs.includes("targetAmount"));
});
