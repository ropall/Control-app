/**
 * Cuerpo crudo de `PATCH /v1/goals/:id`. Edición parcial de los campos planos;
 * la validación de negocio la hace el módulo puro `evaluateGoalUpdate`. Todos
 * los campos son `unknown` hasta validarse.
 *
 * `confirm` es la respuesta del `ConfirmModal`: cuando el cambio es destructivo
 * (reducir el objetivo por debajo del ahorrado) el backend lo exige en `true`
 * para aplicarlo; sin él responde 409 pidiendo confirmación.
 */
export interface UpdateGoalDto {
  name?: unknown;
  /** Monto objetivo como string decimal (p. ej. "5000.00"), nunca float. */
  targetAmount?: unknown;
  /** Fecha límite 'YYYY-MM-DD'; editable a cualquier fecha (avisa si es pasada). */
  deadline?: unknown;
  /** Inmutable: incluirla se rechaza. Presente solo para detectar el intento. */
  currency?: unknown;
  /** Confirmación explícita del usuario para cambios destructivos. */
  confirm?: unknown;
}
