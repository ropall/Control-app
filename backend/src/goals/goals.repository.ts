import { Inject, Injectable } from "@nestjs/common";
import type { Pool } from "pg";

import { PG_POOL } from "../db/pool";
import type { CreateGoalData, GoalRow } from "./goal.types";

/**
 * Acceso a Postgres para `goals`. Selecciona los `NUMERIC` y la `DATE` de forma
 * que conserven su representación textual exacta (sin floats, sin desfases de
 * zona horaria en la fecha).
 */
@Injectable()
export class GoalsRepository {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  private static readonly COLUMNS = `
    id, user_id, name,
    target_amount::text   AS target_amount,
    currency,
    deadline::text        AS deadline,
    current_amount::text  AS current_amount,
    status, created_at, completed_at, deleted_at`;

  async create(data: CreateGoalData): Promise<GoalRow> {
    const result = await this.pool.query<GoalRow>(
      `INSERT INTO goals (user_id, name, target_amount, currency, deadline)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${GoalsRepository.COLUMNS}`,
      [data.userId, data.name, data.targetAmount, data.currency, data.deadline],
    );
    return result.rows[0];
  }

  /** Metas activas (no eliminadas) del usuario, ordenadas por fecha próxima. */
  async listActive(userId: string): Promise<GoalRow[]> {
    const result = await this.pool.query<GoalRow>(
      `SELECT ${GoalsRepository.COLUMNS}
       FROM goals
       WHERE user_id = $1
         AND deleted_at IS NULL
         AND status = 'active'
       ORDER BY deadline ASC, created_at ASC`,
      [userId],
    );
    return result.rows;
  }
}
