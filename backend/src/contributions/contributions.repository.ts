import { Inject, Injectable } from "@nestjs/common";
import type { Pool } from "pg";

import { parseMoney } from "../domain/money";
import { PG_POOL } from "../db/pool";
import type {
  ContributionRow,
  GoalForContribution,
  RecordContributionResult,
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
   * concurrentes no se pisen el total y para reevaluar el piso en 0 contra el
   * saldo realmente vigente (la lectura previa del dominio puede estar obsoleta
   * si otro aporte negativo entró en medio).
   *
   * Devuelve `{ status: "not_found" }` si la meta no existe, no es del usuario o
   * está eliminada; `{ status: "floor" }` si el aporte dejaría el saldo por
   * debajo de 0; `{ status: "ok", row }` al registrarlo.
   */
  async recordContribution(
    goalId: string,
    userId: string,
    amount: string,
  ): Promise<RecordContributionResult> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");

      const goal = await client.query<{ current_amount: string }>(
        `SELECT current_amount::text AS current_amount FROM goals
         WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL
         FOR UPDATE`,
        [goalId, userId],
      );
      if (goal.rowCount === 0) {
        await client.query("ROLLBACK");
        return { status: "not_found" };
      }

      // Piso en 0 autoritativo, bajo el lock de la fila.
      if (parseMoney(goal.rows[0].current_amount) + parseMoney(amount) < 0n) {
        await client.query("ROLLBACK");
        return { status: "floor" };
      }

      const inserted = await client.query<ContributionRow>(
        `INSERT INTO contributions (goal_id, user_id, amount)
         VALUES ($1, $2, $3)
         RETURNING ${ContributionsRepository.COLUMNS}`,
        [goalId, userId, amount],
      );

      // `completed_at` marca la primera culminación (solo historial/orden de
      // la bóveda de "Logrados"); una vez fijada no se vuelve a tocar aquí,
      // aunque un aporte negativo posterior baje el saldo por debajo del
      // objetivo (`isAchieved` se re-deriva; la reactivación es el corte 008).
      await client.query(
        `UPDATE goals
         SET current_amount = current_amount + $2,
             completed_at = CASE
               WHEN completed_at IS NULL AND current_amount + $2 >= target_amount
               THEN now()
               ELSE completed_at
             END
         WHERE id = $1`,
        [goalId, amount],
      );

      await client.query("COMMIT");
      return { status: "ok", row: inserted.rows[0] };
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
