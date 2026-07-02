import type { Money } from "./money";
import { validateDeadlineShape, type ValidationError } from "./goal-validation";

/**
 * `GoalTransitions` — módulo profundo y puro.
 *
 * Decide los efectos de reactivar una meta (lograda, vencida o abandonada)
 * con una nueva fecha límite:
 *
 * - **Conservar saldo** (`keepBalance: true`) → solo cambia la `deadline`; no
 *   genera ningún asiento en el ledger.
 * - **Desde cero** (`keepBalance: false`) → genera un asiento compensatorio
 *   negativo que lleva `current_amount` a 0 (respeta la inmutabilidad del
 *   ledger: nunca se edita el saldo directamente).
 *
 * Reactivar una meta **lograda** (`isAchieved`) restándole el saldo (desde
 * cero) es destructivo — pierde el progreso ya alcanzado — así que exige
 * confirmación explícita del usuario (`ConfirmModal`), igual que reducir el
 * `target_amount` por debajo de lo ahorrado. Conservar saldo nunca la exige,
 * porque no toca el ledger.
 */
export interface ReactivationInput {
  /** Nueva fecha límite 'YYYY-MM-DD'. */
  newDeadline?: unknown;
  /** `true` conserva el saldo actual; `false` lo lleva a 0 (asiento compensatorio). */
  keepBalance?: unknown;
}

/** Estado de la meta que el dominio necesita para decidir sobre la reactivación. */
export interface GoalStateForReactivation {
  /** Total cacheado actual, en unidades mínimas. */
  currentAmount: Money;
  /** `currentAmount >= targetAmount` en el momento de reactivar. */
  isAchieved: boolean;
}

export interface ReactivationDecision {
  /** Errores que impiden reactivar (vacío = válida). */
  errors: ValidationError[];
  /** Si reactivar exige confirmación explícita del usuario. */
  requiresConfirmation: boolean;
  /**
   * Monto del asiento compensatorio a insertar en el ledger (negativo, lleva
   * el saldo a 0). `null` si se conserva el saldo, si hay errores, o si el
   * saldo ya es 0 (un asiento de monto 0 no tiene sentido y viola el CHECK
   * `amount <> 0` del ledger).
   */
  compensatingAmount: Money | null;
  /** Nueva fecha límite validada; `null` si hay errores. */
  newDeadline: string | null;
}

export function evaluateReactivation(
  input: ReactivationInput,
  goal: GoalStateForReactivation,
): ReactivationDecision {
  const errors: ValidationError[] = [];

  const deadlineError = validateDeadlineShape(input.newDeadline);
  if (deadlineError) {
    errors.push({ field: "newDeadline", message: deadlineError.message });
  }

  if (typeof input.keepBalance !== "boolean") {
    errors.push({
      field: "keepBalance",
      message: "keepBalance es obligatorio (boolean).",
    });
  }

  if (errors.length > 0) {
    return {
      errors,
      requiresConfirmation: false,
      compensatingAmount: null,
      newDeadline: null,
    };
  }

  const newDeadline = input.newDeadline as string;
  const keepBalance = input.keepBalance as boolean;

  if (keepBalance) {
    return {
      errors,
      requiresConfirmation: false,
      compensatingAmount: null,
      newDeadline,
    };
  }

  const compensatingAmount =
    goal.currentAmount === 0n ? null : -goal.currentAmount;

  return {
    errors,
    // Solo destructivo (pierde saldo) si la meta estaba lograda.
    requiresConfirmation: goal.isAchieved,
    compensatingAmount,
    newDeadline,
  };
}
