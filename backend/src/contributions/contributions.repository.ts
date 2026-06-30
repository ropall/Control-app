import { Inject, Injectable } from "@nestjs/common";
import type { Pool } from "pg";

import { PG_POOL } from "../db/pool";
import type {
  ContributionRow,
  GoalForContribution,
} from "./contribution.types";

/**
 * Acceso a Postgres para el ledger `contributions`. El registro de un aporte
 * inserta la fila inmutable y actualiza el total cacheado de la meta en la
 * **misma transacción**, garantizando que `goals.current_amount` siempre
 * coincida con `SUM(contributions.amount)`.
 */
@Injectable()
export class ContributionsRepository {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  private static readonly COLUMNS = `
    id, goal_id, user_id,
    amount::text AS amount,
    created_at`;

  /** Estado de la meta para que el dominio decida (incluye eliminadas). */
  async findGoal(
    goalId: string,
    userId: string,
  ): Promise<GoalForContribution | null> {
    const result = await this.pool.query<GoalForContribution>(
      `SELECT current_amount::text AS current_amount, deleted_at
       FROM goals
       WHERE id = $1 AND user_id = $2`,
      [goalId, userId],
    );
    return result.rows[0] ?? null;
  }

  /**
   * Inserta el aporte y suma su monto a `goals.current_amount` en una sola
   * transacción. Bloquea la fila de la meta (`FOR UPDATE`) para que aportes
   * concurrentes no se pisen el total. Devuelve `null` si la meta no existe,
   * no es del usuario o está eliminada.
   */
  async recordContribution(
    goalId: string,
    userId: string,
    amount: string,
  ): Promise<ContributionRow | null> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");

      const goal = await client.query(
        `SELECT id FROM goals
         WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL
         FOR UPDATE`,
        [goalId, userId],
      );
      if (goal.rowCount === 0) {
        await client.query("ROLLBACK");
        return null;
      }

      const inserted = await client.query<ContributionRow>(
        `INSERT INTO contributions (goal_id, user_id, amount)
         VALUES ($1, $2, $3)
         RETURNING ${ContributionsRepository.COLUMNS}`,
        [goalId, userId, amount],
      );

      await client.query(
        `UPDATE goals SET current_amount = current_amount + $2 WHERE id = $1`,
        [goalId, amount],
      );

      await client.query("COMMIT");
      return inserted.rows[0];
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  /** Historial de aportes de la meta en orden cronológico. */
  async listByGoal(
    goalId: string,
    userId: string,
  ): Promise<ContributionRow[]> {
    const result = await this.pool.query<ContributionRow>(
      `SELECT ${ContributionsRepository.COLUMNS}
       FROM contributions
       WHERE goal_id = $1 AND user_id = $2
       ORDER BY created_at ASC, id ASC`,
      [goalId, userId],
    );
    return result.rows;
  }
}
