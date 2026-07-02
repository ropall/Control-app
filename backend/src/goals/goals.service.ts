import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import {
  decodeGoalCursor,
  encodeGoalCursor,
  type GoalCursor,
} from "../domain/goal-cursor";
import { evaluateReactivation } from "../domain/goal-transitions";
import { sortActiveGoals } from "../domain/goal-sorter";
import { evaluateGoalUpdate } from "../domain/goal-update";
import { validateGoalCreation } from "../domain/goal-validation";
import { parseMoney } from "../domain/money";
import type { CreateGoalDto } from "./dto/create-goal.dto";
import type { ReactivateGoalDto } from "./dto/reactivate-goal.dto";
import type { UpdateGoalDto } from "./dto/update-goal.dto";
import { toGoalResponse, today } from "./goal.mapper";
import type {
  GoalResponse,
  GoalRow,
  PaginatedGoalsResponse,
} from "./goal.types";
import { GoalsRepository } from "./goals.repository";

/** Tamaño de página por defecto y máximo para los históricos paginados. */
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

/**
 * Orquesta dominio + persistencia para las metas. Capa fina: valida con el
 * módulo puro, delega en el repositorio y mapea a la respuesta con derivados.
 */
@Injectable()
export class GoalsService {
  constructor(private readonly repository: GoalsRepository) {}

  async createGoal(userId: string, dto: CreateGoalDto): Promise<GoalResponse> {
    const errors = validateGoalCreation(dto, today());
    if (errors.length > 0) {
      throw new BadRequestException({ message: "Validación fallida", errors });
    }

    const row = await this.repository.create({
      userId,
      name: (dto.name as string).trim(),
      targetAmount: dto.targetAmount as string,
      currency: dto.currency as string,
      deadline: dto.deadline as string,
    });

    return toGoalResponse(row);
  }

  /**
   * Edita campos planos de una meta. Decide con el módulo puro: rechaza inválido
   * (400) y, si el cambio es destructivo (reducir el objetivo por debajo del
   * ahorrado) sin `confirm`, responde 409 para que el frontend muestre el
   * `ConfirmModal` y reintente con `confirm: true`.
   */
  async updateGoal(
    userId: string,
    goalId: string,
    dto: UpdateGoalDto,
  ): Promise<GoalResponse> {
    const existing = await this.repository.findById(goalId, userId);
    if (!existing || existing.deleted_at !== null) {
      throw new NotFoundException("Meta no encontrada.");
    }

    const decision = evaluateGoalUpdate(
      dto,
      parseMoney(existing.current_amount),
      today(),
    );
    if (decision.errors.length > 0) {
      throw new BadRequestException({
        message: "Validación fallida",
        errors: decision.errors,
      });
    }
    if (decision.requiresConfirmation && dto.confirm !== true) {
      throw new ConflictException({
        message: "Este cambio requiere confirmación.",
        requiresConfirmation: true,
        warnings: decision.warnings,
      });
    }

    const updated = await this.repository.update(goalId, userId, {
      name: dto.name === undefined ? undefined : (dto.name as string).trim(),
      targetAmount: dto.targetAmount as string | undefined,
      deadline: dto.deadline as string | undefined,
    });
    if (!updated) {
      // La meta se eliminó entre la lectura y la escritura.
      throw new NotFoundException("Meta no encontrada.");
    }

    return toGoalResponse(updated);
  }

  /** Soft-delete de una meta. Conserva su ledger; idempotente por usuario. */
  async deleteGoal(userId: string, goalId: string): Promise<void> {
    const deleted = await this.repository.softDelete(goalId, userId);
    if (!deleted) {
      throw new NotFoundException("Meta no encontrada.");
    }
  }

  /**
   * Marca una meta activa como abandonada. Sale de activos pero conserva su
   * ledger (abandonar ≠ eliminar). La confirmación ("¿seguro?") es
   * responsabilidad del `ConfirmModal` del frontend, igual que eliminar: no
   * hay un 409 aquí porque abandonar no es reversible en números (no toca el
   * ledger), solo en estado.
   */
  async abandonGoal(userId: string, goalId: string): Promise<GoalResponse> {
    const abandoned = await this.repository.abandon(goalId, userId);
    if (!abandoned) {
      throw new NotFoundException("Meta no encontrada o ya abandonada.");
    }
    return toGoalResponse(abandoned);
  }

  /**
   * Reactiva una meta (lograda, vencida o abandonada): la vuelve a activos con
   * una nueva `deadline`. `keepBalance` decide si se conserva el saldo (solo
   * cambia la fecha) o si empieza desde cero (asiento compensatorio que lleva
   * el saldo a 0). Reactivar una lograda restándole el saldo es destructivo:
   * exige `confirm: true` (409 si falta), igual que abandonar/eliminar.
   */
  async reactivateGoal(
    userId: string,
    goalId: string,
    dto: ReactivateGoalDto,
  ): Promise<GoalResponse> {
    const existing = await this.repository.findById(goalId, userId);
    if (!existing || existing.deleted_at !== null) {
      throw new NotFoundException("Meta no encontrada.");
    }

    const currentAmount = parseMoney(existing.current_amount);
    const isAchieved = currentAmount >= parseMoney(existing.target_amount);

    const decision = evaluateReactivation(dto, { currentAmount, isAchieved });
    if (decision.errors.length > 0) {
      throw new BadRequestException({
        message: "Validación fallida",
        errors: decision.errors,
      });
    }
    if (decision.requiresConfirmation && dto.confirm !== true) {
      throw new ConflictException({
        message: "Reactivar esta meta restándole el saldo requiere confirmación.",
        requiresConfirmation: true,
      });
    }

    const reactivated = await this.repository.reactivate(goalId, userId, {
      newDeadline: decision.newDeadline as string,
      compensatingAmount: decision.compensatingAmount,
    });
    if (!reactivated) {
      // La meta se eliminó entre la lectura y la escritura.
      throw new NotFoundException("Meta no encontrada.");
    }

    return toGoalResponse(reactivated);
  }

  async listActiveGoals(userId: string): Promise<GoalResponse[]> {
    const asOf = today();
    const rows = await this.repository.listActive(userId);
    const goals = rows.map((row) => toGoalResponse(row, asOf));
    // `isOverdue` se deriva en el mapper contra la fecha local, así que el orden
    // final (vencidas al tope) solo se conoce aquí, no en el ORDER BY de SQL.
    return sortActiveGoals(goals);
  }

  /**
   * Página de la bóveda de "Logrados", más recientes primero. `cursorRaw` es
   * el cursor opaco devuelto como `nextCursor` de la página anterior (`null`
   * o ausente para la primera página).
   */
  async listAchievedGoals(
    userId: string,
    cursorRaw: string | undefined,
    limitRaw: string | undefined,
  ): Promise<PaginatedGoalsResponse> {
    return this.paginateHistory(
      cursorRaw,
      limitRaw,
      (cursor, limit) => this.repository.listAchieved(userId, cursor, limit),
      (row) => row.completed_at,
    );
  }

  /**
   * Página de la sección "Abandonadas", más recientes primero. Mismo esquema
   * de cursor/paginación que `listAchievedGoals`, ordenado por `abandoned_at`.
   */
  async listAbandonedGoals(
    userId: string,
    cursorRaw: string | undefined,
    limitRaw: string | undefined,
  ): Promise<PaginatedGoalsResponse> {
    return this.paginateHistory(
      cursorRaw,
      limitRaw,
      (cursor, limit) => this.repository.listAbandoned(userId, cursor, limit),
      (row) => row.abandoned_at,
    );
  }

  /**
   * Paginación por cursor compartida por los históricos (Logrados,
   * Abandonadas): solo difieren en de dónde vienen las filas y qué columna de
   * timestamp determina el orden/cursor.
   */
  private async paginateHistory(
    cursorRaw: string | undefined,
    limitRaw: string | undefined,
    fetchRows: (cursor: GoalCursor | null, limit: number) => Promise<GoalRow[]>,
    cursorTimestamp: (row: GoalRow) => Date | null,
  ): Promise<PaginatedGoalsResponse> {
    const cursor = cursorRaw ? decodeGoalCursor(cursorRaw) : null;
    if (cursorRaw && !cursor) {
      throw new BadRequestException("Cursor inválido.");
    }

    const limit = parsePageSize(limitRaw);
    const rows = await fetchRows(cursor, limit + 1);
    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, limit) : rows;
    const last = page[page.length - 1];
    const lastAt = last ? cursorTimestamp(last) : null;

    return {
      items: page.map((row) => toGoalResponse(row)),
      nextCursor:
        hasMore && last && lastAt
          ? encodeGoalCursor({ at: lastAt.toISOString(), id: last.id })
          : null,
    };
  }
}

function parsePageSize(raw: string | undefined): number {
  if (raw === undefined) {
    return DEFAULT_PAGE_SIZE;
  }
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > MAX_PAGE_SIZE) {
    throw new BadRequestException(
      `limit debe ser un entero entre 1 y ${MAX_PAGE_SIZE}.`,
    );
  }
  return parsed;
}
