import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { sortActiveGoals } from "../domain/goal-sorter";
import { evaluateGoalUpdate } from "../domain/goal-update";
import { validateGoalCreation } from "../domain/goal-validation";
import { parseMoney } from "../domain/money";
import type { CreateGoalDto } from "./dto/create-goal.dto";
import type { UpdateGoalDto } from "./dto/update-goal.dto";
import { toGoalResponse, today } from "./goal.mapper";
import type { GoalResponse } from "./goal.types";
import { GoalsRepository } from "./goals.repository";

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

  async listActiveGoals(userId: string): Promise<GoalResponse[]> {
    const asOf = today();
    const rows = await this.repository.listActive(userId);
    const goals = rows.map((row) => toGoalResponse(row, asOf));
    // `isOverdue` se deriva en el mapper contra la fecha local, así que el orden
    // final (vencidas al tope) solo se conoce aquí, no en el ORDER BY de SQL.
    return sortActiveGoals(goals);
  }
}
