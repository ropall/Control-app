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
}

export interface CreateGoalInput {
  name: string;
  targetAmount: string;
  currency: string;
  deadline: string;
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
