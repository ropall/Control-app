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
