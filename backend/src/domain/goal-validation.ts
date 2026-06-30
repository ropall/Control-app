import { parseMoney } from "./money";

/**
 * Validación pura de la creación de una meta (reglas del PRD). No depende de
 * NestJS ni de la BD: recibe la entrada cruda y devuelve la lista de errores
 * (vacía = válida). La capa HTTP la traduce a un 400.
 */
export interface CreateGoalInput {
  name?: unknown;
  targetAmount?: unknown;
  currency?: unknown;
  deadline?: unknown;
}

export interface ValidationError {
  field: string;
  message: string;
}

const NAME_MAX = 80;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Códigos ISO 4217 activos, provistos por ICU. Se calcula una sola vez. */
const ISO_4217: ReadonlySet<string> = new Set(
  Intl.supportedValuesOf("currency"),
);

/**
 * Valida el `name` con las reglas del PRD (obligatorio, 1–80). Devuelve el
 * error o `null`. Compartido por creación y edición para que la regla viva en
 * un solo lugar.
 */
export function validateName(value: unknown): ValidationError | null {
  if (typeof value !== "string" || value.trim().length === 0) {
    return { field: "name", message: "El nombre es obligatorio." };
  }
  if (value.trim().length > NAME_MAX) {
    return {
      field: "name",
      message: `El nombre no puede superar ${NAME_MAX} caracteres.`,
    };
  }
  return null;
}

/** Valida el `targetAmount` (string decimal, > 0). Devuelve el error o `null`. */
export function validateTargetAmount(value: unknown): ValidationError | null {
  if (typeof value !== "string") {
    return {
      field: "targetAmount",
      message: "El monto objetivo es obligatorio (string decimal).",
    };
  }
  try {
    if (parseMoney(value) <= 0n) {
      return {
        field: "targetAmount",
        message: "El monto objetivo debe ser mayor que 0.",
      };
    }
  } catch {
    return {
      field: "targetAmount",
      message: "El monto objetivo tiene un formato inválido.",
    };
  }
  return null;
}

/**
 * Valida la forma de la `deadline` (string 'YYYY-MM-DD' real). NO juzga si es
 * futura: esa regla difiere entre crear (debe ser futura) y editar (se permite
 * el pasado con aviso). Devuelve el error o `null`.
 */
export function validateDeadlineShape(value: unknown): ValidationError | null {
  if (typeof value !== "string" || !ISO_DATE.test(value)) {
    return {
      field: "deadline",
      message: "La fecha límite es obligatoria con formato YYYY-MM-DD.",
    };
  }
  if (!isRealDate(value)) {
    return {
      field: "deadline",
      message: "La fecha límite no es una fecha válida.",
    };
  }
  return null;
}

export function validateGoalCreation(
  input: CreateGoalInput,
  today: string,
): ValidationError[] {
  const errors: ValidationError[] = [];

  const nameError = validateName(input.name);
  if (nameError) errors.push(nameError);

  const targetError = validateTargetAmount(input.targetAmount);
  if (targetError) errors.push(targetError);

  // currency: ISO 4217 válida.
  if (typeof input.currency !== "string" || !ISO_4217.has(input.currency)) {
    errors.push({
      field: "currency",
      message: "La moneda debe ser un código ISO 4217 válido (p. ej. USD).",
    });
  }

  // deadline: forma válida y, al crear, futura.
  const deadlineError = validateDeadlineShape(input.deadline);
  if (deadlineError) {
    errors.push(deadlineError);
  } else if ((input.deadline as string) <= today) {
    errors.push({
      field: "deadline",
      message: "La fecha límite debe ser futura.",
    });
  }

  return errors;
}

/** Verifica que 'YYYY-MM-DD' represente una fecha de calendario real. */
function isRealDate(value: string): boolean {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}
