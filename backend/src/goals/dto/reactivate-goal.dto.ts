/**
 * Cuerpo crudo de `POST /v1/goals/:id/reactivate`. La validación de negocio la
 * hace el módulo puro `evaluateReactivation` (dominio). Todos los campos son
 * `unknown` hasta validarse.
 */
export interface ReactivateGoalDto {
  /** Nueva fecha límite 'YYYY-MM-DD'. */
  newDeadline?: unknown;
  /** `true` conserva el saldo actual; `false` lo lleva a 0 (asiento compensatorio). */
  keepBalance?: unknown;
  /** Confirmación explícita del usuario para reactivar una lograda restándole saldo. */
  confirm?: unknown;
}
