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

export function validateGoalCreation(
  input: CreateGoalInput,
  today: string,
): ValidationError[] {
  const errors: ValidationError[] = [];

  // name: obligatorio, 1–80 caracteres.
  if (typeof input.name !== "string" || input.name.trim().length === 0) {
    errors.push({ field: "name", message: "El nombre es obligatorio." });
  } else if (input.name.trim().length > NAME_MAX) {
    errors.push({
      field: "name",
      message: `El nombre no puede superar ${NAME_MAX} caracteres.`,
    });
  }

  // targetAmount: obligatorio, > 0, decimal exacto.
  if (typeof input.targetAmount !== "string") {
    errors.push({
      field: "targetAmount",
      message: "El monto objetivo es obligatorio (string decimal).",
    });
  } else {
    try {
      if (parseMoney(input.targetAmount) <= 0n) {
        errors.push({
          field: "targetAmount",
          message: "El monto objetivo debe ser mayor que 0.",
        });
      }
    } catch {
      errors.push({
        field: "targetAmount",
        message: "El monto objetivo tiene un formato inválido.",
      });
    }
  }

  // currency: ISO 4217 válida.
  if (typeof input.currency !== "string" || !ISO_4217.has(input.currency)) {
    errors.push({
      field: "currency",
      message: "La moneda debe ser un código ISO 4217 válido (p. ej. USD).",
    });
  }

  // deadline: obligatoria, fecha válida y futura al crear.
  if (typeof input.deadline !== "string" || !ISO_DATE.test(input.deadline)) {
    errors.push({
      field: "deadline",
      message: "La fecha límite es obligatoria con formato YYYY-MM-DD.",
    });
  } else if (!isRealDate(input.deadline)) {
    errors.push({
      field: "deadline",
      message: "La fecha límite no es una fecha válida.",
    });
  } else if (input.deadline <= today) {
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
