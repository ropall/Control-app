import type { GoalStatus } from "../domain/types";

/**
 * Fila de `goals` tal como la devuelve Postgres. Los montos `NUMERIC` llegan
 * como string (node-postgres no los convierte a float) y `deadline` se
 * selecciona como texto 'YYYY-MM-DD'.
 */
export interface GoalRow {
  id: string;
  user_id: string;
  name: string;
  target_amount: string;
  currency: string;
  deadline: string;
  current_amount: string;
  status: GoalStatus;
  created_at: Date;
  completed_at: Date | null;
  abandoned_at: Date | null;
  deleted_at: Date | null;
}

/** Datos validados para crear una meta. */
export interface CreateGoalData {
  userId: string;
  name: string;
  targetAmount: string;
  currency: string;
  deadline: string;
}

/** Forma de cada meta en la respuesta de la API (campos derivados incluidos). */
export interface GoalResponse {
  id: string;
  name: string;
  currency: string;
  deadline: string;
  status: GoalStatus;
  targetAmount: string;
  currentAmount: string;
  remainingAmount: string;
  progressPercent: number;
  isAchieved: boolean;
  isOverdue: boolean;
  createdAt: string;
  completedAt: string | null;
  abandonedAt: string | null;
}

/** Página de un histórico (Logrados, Abandonadas) paginado por cursor. */
export interface PaginatedGoalsResponse {
  items: GoalResponse[];
  nextCursor: string | null;
}
