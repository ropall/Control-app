import { test } from "node:test";
import assert from "node:assert/strict";

import { deriveGoalFields } from "./goal-calculator";

const TODAY = "2026-06-29";

test("remainingAmount es objetivo menos ahorrado", () => {
  const fields = deriveGoalFields(
    { targetAmount: 100000n, currentAmount: 30000n, deadline: "2026-12-31" },
    TODAY,
  );
  assert.equal(fields.remainingAmount, 70000n);
});

test("remainingAmount nunca es negativo cuando se supera el objetivo", () => {
  const fields = deriveGoalFields(
    { targetAmount: 100000n, currentAmount: 120000n, deadline: "2026-12-31" },
    TODAY,
  );
  assert.equal(fields.remainingAmount, 0n);
});

test("progressPercent refleja el avance proporcional", () => {
  const fields = deriveGoalFields(
    { targetAmount: 100000n, currentAmount: 25000n, deadline: "2026-12-31" },
    TODAY,
  );
  assert.equal(fields.progressPercent, 25);
});

test("progressPercent conserva hasta dos decimales sin error de flotante", () => {
  const fields = deriveGoalFields(
    { targetAmount: 30000n, currentAmount: 10000n, deadline: "2026-12-31" },
    TODAY,
  );
  // 10000 / 30000 = 33.33%
  assert.equal(fields.progressPercent, 33.33);
});

test("progressPercent se topa en 100 aunque se supere el objetivo", () => {
  const fields = deriveGoalFields(
    { targetAmount: 100000n, currentAmount: 150000n, deadline: "2026-12-31" },
    TODAY,
  );
  assert.equal(fields.progressPercent, 100);
});

test("isAchieved es verdadero en el límite exacto current == target", () => {
  const fields = deriveGoalFields(
    { targetAmount: 100000n, currentAmount: 100000n, deadline: "2026-12-31" },
    TODAY,
  );
  assert.equal(fields.isAchieved, true);
  assert.equal(fields.remainingAmount, 0n);
  assert.equal(fields.progressPercent, 100);
});

test("isAchieved es falso justo por debajo del objetivo", () => {
  const fields = deriveGoalFields(
    { targetAmount: 100000n, currentAmount: 99999n, deadline: "2026-12-31" },
    TODAY,
  );
  assert.equal(fields.isAchieved, false);
});

test("isOverdue es verdadero si la fecha pasó y no se logró", () => {
  const fields = deriveGoalFields(
    { targetAmount: 100000n, currentAmount: 50000n, deadline: "2026-06-28" },
    TODAY,
  );
  assert.equal(fields.isOverdue, true);
});

test("una meta vencida pero lograda no se considera vencida", () => {
  const fields = deriveGoalFields(
    { targetAmount: 100000n, currentAmount: 100000n, deadline: "2026-06-28" },
    TODAY,
  );
  assert.equal(fields.isOverdue, false);
});

test("una meta con fecha de hoy todavía no está vencida", () => {
  const fields = deriveGoalFields(
    { targetAmount: 100000n, currentAmount: 0n, deadline: TODAY },
    TODAY,
  );
  assert.equal(fields.isOverdue, false);
});

test("progressPercent es 0 cuando no hay ahorro", () => {
  const fields = deriveGoalFields(
    { targetAmount: 100000n, currentAmount: 0n, deadline: "2026-12-31" },
    TODAY,
  );
  assert.equal(fields.progressPercent, 0);
});
