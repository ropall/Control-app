import type { DerivedGoalFields, GoalSnapshot } from "./types";

/**
 * `GoalCalculator` — módulo profundo y puro.
 *
 * Dado el objetivo, el total cacheado y la fecha límite de una meta, deriva los
 * campos de solo lectura que expone la API. Es la única fuente de estas reglas;
 * el frontend nunca las recalcula.
 *
 * Toda la aritmética monetaria es en `bigint` (unidades mínimas) para evitar
 * error de punto flotante. El porcentaje se calcula con precisión de 2 decimales
 * vía enteros (basis points) y luego se convierte a `number` solo para mostrar.
 */
export function deriveGoalFields(
  goal: GoalSnapshot,
  today: string,
): DerivedGoalFields {
  const { targetAmount, currentAmount, deadline } = goal;

  const isAchieved = currentAmount >= targetAmount;
  const remainingAmount = isAchieved ? 0n : targetAmount - currentAmount;

  const progressPercent = computeProgressPercent(currentAmount, targetAmount);

  // `deadline` y `today` son fechas ISO 'YYYY-MM-DD'; el orden lexicográfico
  // coincide con el cronológico, así que la comparación de strings es válida.
  const isOverdue = deadline < today && currentAmount < targetAmount;

  return {
    currentAmount,
    remainingAmount,
    progressPercent,
    isAchieved,
    isOverdue,
  };
}

/**
 * Porcentaje de avance 0–100 con hasta 2 decimales, topado en 100. Se calcula
 * en basis points (×10000) con enteros para no perder precisión.
 */
function computeProgressPercent(current: bigint, target: bigint): number {
  if (target <= 0n) {
    return 0;
  }
  const cappedCurrent = current > target ? target : current;
  const basisPoints = (cappedCurrent * 10000n) / target; // truncado, 0–10000
  return Number(basisPoints) / 100;
}
