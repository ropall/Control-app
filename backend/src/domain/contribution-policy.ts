import { parseMoney, type Money } from "./money";

/**
 * `ContributionPolicy` — módulo profundo y puro.
 *
 * Valida un aporte (monto ≠ 0, formato decimal exacto, meta no eliminada) y
 * determina qué confirmaciones exige. Es la única fuente de estas reglas; la
 * capa HTTP traduce los errores a un 400.
 *
 * Corte 002: solo aportes positivos. El piso en 0 para montos negativos y la
 * confirmación que exigen se abordan en el corte 004; por eso `amount` queda
 * parseado en el resultado para que la transacción no lo vuelva a interpretar.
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

  if (errors.length > 0) {
    return { errors, requiresConfirmation: false, amount: null };
  }

  // Corte 002: solo positivos, que nunca requieren confirmación.
  return { errors, requiresConfirmation: false, amount };
}
