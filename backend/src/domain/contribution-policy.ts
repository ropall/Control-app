import { parseMoney, type Money } from "./money";

/**
 * `ContributionPolicy` — módulo profundo y puro.
 *
 * Valida un aporte (monto ≠ 0, formato decimal exacto, meta no eliminada) y
 * determina qué confirmaciones exige. Es la única fuente de estas reglas; la
 * capa HTTP traduce los errores a un 400.
 *
 * Aportes positivos y negativos (correcciones/retiros). Un aporte negativo es
 * válido mientras no deje el saldo por debajo de 0 (`currentAmount + amount >= 0`,
 * piso inclusivo) y siempre exige confirmación explícita del usuario. El monto
 * queda parseado en el resultado para que la transacción no lo reinterprete.
 */
export interface ContributionInput {
  /** Monto del aporte como string decimal (p. ej. "50.00"), nunca float. */
  amount?: unknown;
}

/** Estado de la meta que el dominio necesita para decidir sobre un aporte. */
export interface GoalState {
  /** Total cacheado actual, en unidades mínimas. */
  currentAmount: Money;
  /** La meta está eliminada (soft-delete): no admite aportes. */
  isDeleted: boolean;
}

export interface ContributionError {
  field: string;
  message: string;
}

export interface ContributionDecision {
  /** Errores que impiden registrar el aporte (vacío = válido). */
  errors: ContributionError[];
  /** Si registrar el aporte exige confirmación explícita del usuario. */
  requiresConfirmation: boolean;
  /** Monto parseado en unidades mínimas; `null` si la entrada es inválida. */
  amount: Money | null;
}

export function evaluateContribution(
  input: ContributionInput,
  goal: GoalState,
): ContributionDecision {
  const errors: ContributionError[] = [];

  // amount: obligatorio, string decimal, ≠ 0.
  let amount: Money | null = null;
  if (typeof input.amount !== "string") {
    errors.push({
      field: "amount",
      message: "El monto del aporte es obligatorio (string decimal).",
    });
  } else {
    try {
      const parsed = parseMoney(input.amount);
      if (parsed === 0n) {
        errors.push({ field: "amount", message: "El monto no puede ser 0." });
      } else {
        amount = parsed;
      }
    } catch {
      errors.push({
        field: "amount",
        message: "El monto del aporte tiene un formato inválido.",
      });
    }
  }

  // La meta debe existir y no estar eliminada.
  if (goal.isDeleted) {
    errors.push({
      field: "goal",
      message: "No se pueden registrar aportes en una meta eliminada.",
    });
  }

  // Piso en 0: un aporte negativo no puede dejar el saldo por debajo de 0.
  if (amount !== null && amount < 0n && goal.currentAmount + amount < 0n) {
    errors.push({
      field: "amount",
      message: "Un aporte negativo no puede dejar el saldo por debajo de 0.",
    });
  }

  if (errors.length > 0) {
    return { errors, requiresConfirmation: false, amount: null };
  }

  // Un aporte negativo (corrección/retiro) exige confirmación; uno positivo no.
  // Sin errores, `amount` ya está parseado (no null).
  return { errors, requiresConfirmation: amount !== null && amount < 0n, amount };
}
