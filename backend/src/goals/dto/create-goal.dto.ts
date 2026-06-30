/**
 * Cuerpo crudo de `POST /v1/goals`. La validación de negocio la hace el módulo
 * puro `validateGoalCreation` (dominio), no decoradores, para que la regla viva
 * en un solo lugar. Todos los campos son `unknown` hasta validarse.
 */
export interface CreateGoalDto {
  name?: unknown;
  /** Monto objetivo como string decimal (p. ej. "5000.00"), nunca float. */
  targetAmount?: unknown;
  /** Código ISO 4217 (p. ej. "USD"). */
  currency?: unknown;
  /** Fecha límite 'YYYY-MM-DD', futura al crear. */
  deadline?: unknown;
}
