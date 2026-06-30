import { parseMoney, type Money } from "./money";
import {
  validateDeadlineShape,
  validateName,
  validateTargetAmount,
  type ValidationError,
} from "./goal-validation";

/**
 * Validación pura de la **edición** de una meta (PATCH). Reutiliza las reglas
 * de creación campo a campo, con dos diferencias del PRD:
 *
 * - La `deadline` puede quedar en el pasado: se permite con un aviso (warning),
 *   no es un error.
 * - La `currency` es inmutable: incluirla en la edición es un error.
 *
 * Además decide qué cambios exigen confirmación explícita del usuario
 * (`ConfirmModal`): por ahora, reducir `target_amount` por debajo del saldo ya
 * ahorrado. Es la única fuente de estas reglas; la capa HTTP la traduce a un
 * 400 (errores), 409 (requiere confirmación no otorgada) o aplica el cambio.
 */
export interface UpdateGoalInput {
  name?: unknown;
  targetAmount?: unknown;
  deadline?: unknown;
  currency?: unknown;
}

export interface UpdateGoalDecision {
  /** Errores que impiden aplicar la edición (vacío = válida). */
  errors: ValidationError[];
  /** Avisos no bloqueantes (p. ej. fecha límite en el pasado). */
  warnings: ValidationError[];
  /** Si aplicar la edición exige confirmación explícita del usuario. */
  requiresConfirmation: boolean;
}

export function evaluateGoalUpdate(
  input: UpdateGoalInput,
  currentAmount: Money,
  today: string,
): UpdateGoalDecision {
  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];
  let requiresConfirmation = false;

  // La moneda es inmutable: intentar cambiarla se rechaza.
  if (input.currency !== undefined) {
    errors.push({
      field: "currency",
      message: "La moneda es inmutable y no puede modificarse.",
    });
  }

  if (input.name !== undefined) {
    const nameError = validateName(input.name);
    if (nameError) errors.push(nameError);
  }

  if (input.targetAmount !== undefined) {
    const targetError = validateTargetAmount(input.targetAmount);
    if (targetError) {
      errors.push(targetError);
    } else if (parseMoney(input.targetAmount as string) < currentAmount) {
      // Reducir el objetivo por debajo de lo ya ahorrado es destructivo.
      requiresConfirmation = true;
    }
  }

  if (input.deadline !== undefined) {
    const deadlineError = validateDeadlineShape(input.deadline);
    if (deadlineError) {
      errors.push(deadlineError);
    } else if ((input.deadline as string) <= today) {
      warnings.push({
        field: "deadline",
        message: "La fecha límite quedó en el pasado.",
      });
    }
  }

  // Debe haber al menos un campo editable presente.
  if (
    input.name === undefined &&
    input.targetAmount === undefined &&
    input.deadline === undefined &&
    input.currency === undefined
  ) {
    errors.push({
      field: "goal",
      message: "No hay cambios que aplicar.",
    });
  }

  return { errors, warnings, requiresConfirmation };
}
