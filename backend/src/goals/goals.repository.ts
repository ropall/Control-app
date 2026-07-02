import { Inject, Injectable } from "@nestjs/common";
import type { Pool } from "pg";

import type { GoalCursor } from "../domain/goal-cursor";
import { formatMoney, type Money } from "../domain/money";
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
    status, created_at, completed_at, abandoned_at, deleted_at`;

  async create(data: CreateGoalData): Promise<GoalRow> {
    const result = await this.pool.query<GoalRow>(
      `INSERT INTO goals (user_id, name, target_amount, currency, deadline)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${GoalsRepository.COLUMNS}`,
      [data.userId, data.name, data.targetAmount, data.currency, data.deadline],
    );
    return result.rows[0];
  }

  /** Una meta del usuario, viva o eliminada. `null` si no existe o no es suya. */
  async findById(goalId: string, userId: string): Promise<GoalRow | null> {
    const result = await this.pool.query<GoalRow>(
      `SELECT ${GoalsRepository.COLUMNS}
       FROM goals
       WHERE id = $1 AND user_id = $2`,
      [goalId, userId],
    );
    return result.rows[0] ?? null;
  }

  /**
   * Aplica una edición parcial de campos planos. Solo escribe los campos
   * presentes en `changes`; `currency` y los montos cacheados nunca se tocan
   * aquí. Devuelve la fila actualizada, o `null` si la meta no existe, no es del
   * usuario o está eliminada.
   */
  async update(
    goalId: string,
    userId: string,
    changes: { name?: string; targetAmount?: string; deadline?: string },
  ): Promise<GoalRow | null> {
    const sets: string[] = [];
    const values: unknown[] = [goalId, userId];

    if (changes.name !== undefined) {
      values.push(changes.name);
      sets.push(`name = $${values.length}`);
    }
    if (changes.targetAmount !== undefined) {
      values.push(changes.targetAmount);
      sets.push(`target_amount = $${values.length}`);
    }
    if (changes.deadline !== undefined) {
      values.push(changes.deadline);
      sets.push(`deadline = $${values.length}`);
    }

    if (sets.length === 0) {
      // Nada que escribir: devolvemos la fila vigente sin tocar la BD.
      return this.findById(goalId, userId);
    }

    const result = await this.pool.query<GoalRow>(
      `UPDATE goals SET ${sets.join(", ")}
       WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL
       RETURNING ${GoalsRepository.COLUMNS}`,
      values,
    );
    return result.rows[0] ?? null;
  }

  /**
   * Soft-delete: marca `deleted_at` para ocultar la meta de todas las vistas
   * conservando su ledger. Devuelve `true` si marcó una meta viva del usuario.
   */
  async softDelete(goalId: string, userId: string): Promise<boolean> {
    const result = await this.pool.query(
      `UPDATE goals SET deleted_at = now()
       WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL`,
      [goalId, userId],
    );
    return (result.rowCount ?? 0) > 0;
  }

  /**
   * Metas activas (no eliminadas, no logradas) del usuario, ordenadas por
   * fecha próxima. Las logradas (`current_amount >= target_amount`) se
   * excluyen: viven en la bóveda de "Logrados" (`listAchieved`).
   */
  async listActive(userId: string): Promise<GoalRow[]> {
    const result = await this.pool.query<GoalRow>(
      `SELECT ${GoalsRepository.COLUMNS}
       FROM goals
       WHERE user_id = $1
         AND deleted_at IS NULL
         AND status = 'active'
         AND current_amount < target_amount
       ORDER BY deadline ASC, created_at ASC`,
      [userId],
    );
    return result.rows;
  }

  /**
   * Página de metas logradas (`status='active'` y `current_amount >=
   * target_amount`) del usuario, más recientes primero. `cursor` es la
   * posición `(completed_at, id)` de la última fila ya vista; `null` trae la
   * primera página. Pide `limit + 1` filas para que el servicio detecte si hay
   * página siguiente sin una segunda consulta.
   */
  async listAchieved(
    userId: string,
    cursor: GoalCursor | null,
    limit: number,
  ): Promise<GoalRow[]> {
    const values: unknown[] = [userId, limit];
    let cursorClause = "";
    if (cursor) {
      values.push(cursor.at, cursor.id);
      cursorClause = `AND (completed_at, id) < ($3::timestamptz, $4::uuid)`;
    }

    const result = await this.pool.query<GoalRow>(
      `SELECT ${GoalsRepository.COLUMNS}
       FROM goals
       WHERE user_id = $1
         AND deleted_at IS NULL
         AND status = 'active'
         AND current_amount >= target_amount
         ${cursorClause}
       ORDER BY completed_at DESC, id DESC
       LIMIT $2`,
      values,
    );
    return result.rows;
  }

  /**
   * Página de metas abandonadas (`status='abandoned'`) del usuario, más
   * recientes primero. Mismo esquema de cursor que `listAchieved`, pero
   * ordenado por `abandoned_at`.
   */
  async listAbandoned(
    userId: string,
    cursor: GoalCursor | null,
    limit: number,
  ): Promise<GoalRow[]> {
    const values: unknown[] = [userId, limit];
    let cursorClause = "";
    if (cursor) {
      values.push(cursor.at, cursor.id);
      cursorClause = `AND (abandoned_at, id) < ($3::timestamptz, $4::uuid)`;
    }

    const result = await this.pool.query<GoalRow>(
      `SELECT ${GoalsRepository.COLUMNS}
       FROM goals
       WHERE user_id = $1
         AND deleted_at IS NULL
         AND status = 'abandoned'
         ${cursorClause}
       ORDER BY abandoned_at DESC, id DESC
       LIMIT $2`,
      values,
    );
    return result.rows;
  }

  /**
   * Marca una meta activa como abandonada (`status='abandoned'`,
   * `abandoned_at=now()`). Conserva su ledger; no es un borrado. Devuelve
   * `null` si la meta no existe, no es del usuario, está eliminada o ya no
   * está activa (idempotencia: no se puede volver a abandonar).
   */
  async abandon(goalId: string, userId: string): Promise<GoalRow | null> {
    const result = await this.pool.query<GoalRow>(
      `UPDATE goals SET status = 'abandoned', abandoned_at = now()
       WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL AND status = 'active'
       RETURNING ${GoalsRepository.COLUMNS}`,
      [goalId, userId],
    );
    return result.rows[0] ?? null;
  }

  /**
   * Reactiva una meta (lograda, vencida o abandonada): la vuelve a
   * `status='active'` con la nueva `deadline` y, si `compensatingAmount` no es
   * `null`, inserta ese asiento en el ledger para llevar el saldo a 0 en la
   * **misma transacción** (mismo patrón que `ContributionsRepository`). Devuelve
   * `null` si la meta no existe, no es del usuario o está eliminada.
   */
  async reactivate(
    goalId: string,
    userId: string,
    changes: { newDeadline: string; compensatingAmount: Money | null },
  ): Promise<GoalRow | null> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");

      const goal = await client.query(
        `SELECT 1 FROM goals
         WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL
         FOR UPDATE`,
        [goalId, userId],
      );
      if (goal.rowCount === 0) {
        await client.query("ROLLBACK");
        return null;
      }

      if (changes.compensatingAmount !== null) {
        await client.query(
          `INSERT INTO contributions (goal_id, user_id, amount)
           VALUES ($1, $2, $3)`,
          [goalId, userId, formatMoney(changes.compensatingAmount)],
        );
      }

      const updated = await client.query<GoalRow>(
        `UPDATE goals
         SET deadline = $3,
             status = 'active',
             current_amount = current_amount + $4
         WHERE id = $1 AND user_id = $2
         RETURNING ${GoalsRepository.COLUMNS}`,
        [
          goalId,
          userId,
          changes.newDeadline,
          formatMoney(changes.compensatingAmount ?? 0n),
        ],
      );

      await client.query("COMMIT");
      return updated.rows[0];
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }
}
