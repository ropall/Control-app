/**
 * Cuerpo crudo de `POST /v1/goals/:id/contributions`. La validación de negocio
 * la hace el módulo puro `evaluateContribution` (dominio), no decoradores, para
 * que la regla viva en un solo lugar. El campo es `unknown` hasta validarse.
 */
export interface CreateContributionDto {
  /** Monto del aporte como string decimal (p. ej. "50.00"), nunca float. */
  amount?: unknown;
  /**
   * Confirmación explícita del usuario. Requerida para aportes negativos
   * (correcciones/retiros): sin ella el servicio responde 409 y el frontend
   * muestra el `ConfirmModal`.
   */
  confirm?: unknown;
}
