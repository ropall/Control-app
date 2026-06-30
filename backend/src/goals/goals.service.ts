import { BadRequestException, Injectable } from "@nestjs/common";

import { sortActiveGoals } from "../domain/goal-sorter";
import { validateGoalCreation } from "../domain/goal-validation";
import type { CreateGoalDto } from "./dto/create-goal.dto";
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

  async listActiveGoals(userId: string): Promise<GoalResponse[]> {
    const asOf = today();
    const rows = await this.repository.listActive(userId);
    const goals = rows.map((row) => toGoalResponse(row, asOf));
    // `isOverdue` se deriva en el mapper contra la fecha local, así que el orden
    // final (vencidas al tope) solo se conoce aquí, no en el ORDER BY de SQL.
    return sortActiveGoals(goals);
  }
}
