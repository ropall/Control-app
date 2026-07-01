/**
 * Fila de `contributions` tal como la devuelve Postgres. `amount` (NUMERIC)
 * llega como string para preservar la precisión decimal.
 */
export interface ContributionRow {
  id: string;
  goal_id: string;
  user_id: string;
  amount: string;
  created_at: Date;
}

/** Forma de cada aporte en la respuesta de la API. */
export interface ContributionResponse {
  id: string;
  goalId: string;
  amount: string;
  createdAt: string;
}

/** Estado mínimo de una meta necesario para decidir y registrar un aporte. */
export interface GoalForContribution {
  current_amount: string;
  deleted_at: Date | null;
}

/**
 * Resultado del registro transaccional de un aporte. `floor` distingue el
 * rechazo por piso en 0 (reevaluado bajo el lock) de la meta inexistente, para
 * que el servicio traduzca cada caso a su HTTP correcto (400 vs 404).
 */
export type RecordContributionResult =
  | { status: "ok"; row: ContributionRow }
  | { status: "not_found" }
  | { status: "floor" };
