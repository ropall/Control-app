import { deriveGoalFields } from "../domain/goal-calculator";
import { formatMoney, parseMoney } from "../domain/money";
import type { GoalRow, GoalResponse } from "./goal.types";

/** Fecha local del usuario (Fase 1: UTC del servidor), como 'YYYY-MM-DD'. */
export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Traduce una fila de `goals` a la respuesta de la API, calculando los campos
 * derivados con `GoalCalculator`. Los montos se serializan como string decimal,
 * nunca como float.
 */
export function toGoalResponse(row: GoalRow, asOf: string = today()): GoalResponse {
  const derived = deriveGoalFields(
    {
      targetAmount: parseMoney(row.target_amount),
      currentAmount: parseMoney(row.current_amount),
      deadline: row.deadline,
    },
    asOf,
  );

  return {
    id: row.id,
    name: row.name,
    currency: row.currency,
    deadline: row.deadline,
    status: row.status,
    targetAmount: formatMoney(parseMoney(row.target_amount)),
    currentAmount: formatMoney(derived.currentAmount),
    remainingAmount: formatMoney(derived.remainingAmount),
    progressPercent: derived.progressPercent,
    isAchieved: derived.isAchieved,
    isOverdue: derived.isOverdue,
    createdAt: row.created_at.toISOString(),
    completedAt: row.completed_at ? row.completed_at.toISOString() : null,
    abandonedAt: row.abandoned_at ? row.abandoned_at.toISOString() : null,
  };
}
