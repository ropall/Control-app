/** Espejo del contrato de la API. Los montos llegan como string decimal. */
export interface Goal {
  id: string;
  name: string;
  currency: string;
  deadline: string;
  status: "active" | "abandoned";
  targetAmount: string;
  currentAmount: string;
  remainingAmount: string;
  progressPercent: number;
  isAchieved: boolean;
  isOverdue: boolean;
  createdAt: string;
  completedAt: string | null;
  abandonedAt: string | null;
}

/** Página de un histórico (Logrados, Abandonadas) paginado por cursor. */
export interface PaginatedGoals {
  items: Goal[];
  nextCursor: string | null;
}

export interface CreateGoalInput {
  name: string;
  targetAmount: string;
  currency: string;
  deadline: string;
}

/** Edición parcial de campos planos. `confirm` responde al `ConfirmModal`. */
export interface UpdateGoalInput {
  name?: string;
  targetAmount?: string;
  deadline?: string;
  confirm?: boolean;
}

/** Aporte del ledger tal como lo devuelve la API. */
export interface Contribution {
  id: string;
  goalId: string;
  amount: string;
  createdAt: string;
}

export interface CreateContributionInput {
  amount: string;
  /** Confirma un aporte negativo (corrección/retiro). Responde al `ConfirmModal`. */
  confirm?: boolean;
}

/** Reactiva una meta lograda, vencida o abandonada. */
export interface ReactivateGoalInput {
  /** Nueva fecha límite 'YYYY-MM-DD'. */
  newDeadline: string;
  /** `true` conserva el saldo actual; `false` lo lleva a 0. */
  keepBalance: boolean;
  /** Confirma reactivar una lograda restándole el saldo. Responde al `ConfirmModal`. */
  confirm?: boolean;
}

export interface FieldError {
  field: string;
  message: string;
}

/** Error de validación 400 del backend, con los campos rechazados. */
export class ApiValidationError extends Error {
  constructor(public readonly errors: FieldError[]) {
    super("Validación fallida");
    this.name = "ApiValidationError";
  }
}

/**
 * El backend (409) rechazó un cambio destructivo por falta de confirmación. El
 * frontend muestra el `ConfirmModal` y reintenta con `confirm: true`.
 */
export class ConfirmationRequiredError extends Error {
  constructor(message = "Este cambio requiere confirmación.") {
    super(message);
    this.name = "ConfirmationRequiredError";
  }
}
