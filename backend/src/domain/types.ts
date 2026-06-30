import type { Money } from "./money";

/** Estado explícito persistido de una meta. */
export type GoalStatus = "active" | "abandoned";

/**
 * Snapshot mínimo de una meta que necesita el dominio puro para derivar
 * campos. No es la fila de la BD ni el DTO de la API: solo lo que las reglas
 * de negocio requieren.
 */
export interface GoalSnapshot {
  /** Objetivo de ahorro, en unidades mínimas. */
  targetAmount: Money;
  /** Total cacheado ahorrado, en unidades mínimas. */
  currentAmount: Money;
  /** Fecha límite como fecha local 'YYYY-MM-DD'. */
  deadline: string;
}

/**
 * Campos derivados de solo lectura que la API expone en cada meta. El frontend
 * nunca los recalcula: son la única fuente de las reglas de negocio.
 */
export interface DerivedGoalFields {
  /** En unidades mínimas (se serializa como string en el borde). */
  currentAmount: Money;
  /** Restante hasta el objetivo, nunca negativo, en unidades mínimas. */
  remainingAmount: Money;
  /** Porcentaje de avance 0–100 (puede ser fraccionario, hasta 2 decimales). */
  progressPercent: number;
  /** `currentAmount >= targetAmount`. */
  isAchieved: boolean;
  /** `deadline < hoy` y aún no lograda. */
  isOverdue: boolean;
}
