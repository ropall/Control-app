/**
 * Dinero con precisión decimal exacta.
 *
 * El dominio representa cantidades monetarias como `bigint` de unidades
 * mínimas (centavos), nunca como `number` flotante de JS. Esto evita el error
 * de punto flotante y coincide con `NUMERIC(14,2)` de Postgres.
 *
 * En el borde de la API el dinero se serializa como string (p. ej. "1234.56"),
 * nunca como number.
 */

/** Cantidad monetaria en unidades mínimas (centavos). */
export type Money = bigint;

/** Número de decimales de las monedas soportadas (Fase 1: todas con 2). */
const SCALE = 2n;
const SCALE_FACTOR = 100n; // 10 ** SCALE

const MONEY_PATTERN = /^-?\d+(\.\d{1,2})?$/;

/**
 * Convierte una representación decimal en string ("1234.56") a unidades
 * mínimas (123456n). Rechaza formatos inválidos para no perder precisión.
 */
export function parseMoney(value: string): Money {
  const trimmed = value.trim();
  if (!MONEY_PATTERN.test(trimmed)) {
    throw new Error(`Monto inválido: "${value}"`);
  }

  const negative = trimmed.startsWith("-");
  const unsigned = negative ? trimmed.slice(1) : trimmed;
  const [whole, fraction = ""] = unsigned.split(".");
  const paddedFraction = fraction.padEnd(Number(SCALE), "0");

  const units = BigInt(whole) * SCALE_FACTOR + BigInt(paddedFraction);
  return negative ? -units : units;
}

/**
 * Convierte unidades mínimas (123456n) a su representación decimal en string
 * ("1234.56") para el borde de la API.
 */
export function formatMoney(amount: Money): string {
  const negative = amount < 0n;
  const abs = negative ? -amount : amount;
  const whole = abs / SCALE_FACTOR;
  const fraction = abs % SCALE_FACTOR;
  const fractionStr = fraction.toString().padStart(Number(SCALE), "0");
  return `${negative ? "-" : ""}${whole.toString()}.${fractionStr}`;
}
