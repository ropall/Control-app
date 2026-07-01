import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { evaluateContribution } from "../domain/contribution-policy";
import { formatMoney, parseMoney } from "../domain/money";
import type { CreateContributionDto } from "./dto/create-contribution.dto";
import type {
  ContributionResponse,
  ContributionRow,
} from "./contribution.types";
import { ContributionsRepository } from "./contributions.repository";

/**
 * Orquesta dominio + persistencia para los aportes. Capa fina: decide con el
 * módulo puro `ContributionPolicy` y delega el registro transaccional en el
 * repositorio.
 */
@Injectable()
export class ContributionsService {
  constructor(private readonly repository: ContributionsRepository) {}

  async addContribution(
    userId: string,
    goalId: string,
    dto: CreateContributionDto,
  ): Promise<ContributionResponse> {
    const goal = await this.repository.findGoal(goalId, userId);
    if (!goal) {
      throw new NotFoundException("Meta no encontrada.");
    }

    const decision = evaluateContribution(dto, {
      currentAmount: parseMoney(goal.current_amount),
      isDeleted: goal.deleted_at !== null,
    });
    if (decision.errors.length > 0) {
      throw new BadRequestException({
        message: "Validación fallida",
        errors: decision.errors,
      });
    }
    if (decision.requiresConfirmation && dto.confirm !== true) {
      // Aporte negativo (corrección/retiro): exige confirmación explícita.
      throw new ConflictException({
        message: "Este aporte requiere confirmación.",
        requiresConfirmation: true,
      });
    }

    // El monto ya viene parseado y validado por el dominio; lo serializamos en
    // forma canónica para la transacción.
    const result = await this.repository.recordContribution(
      goalId,
      userId,
      formatMoney(decision.amount as bigint),
    );
    if (result.status === "not_found") {
      // La meta se eliminó entre la lectura y la transacción.
      throw new NotFoundException("Meta no encontrada.");
    }
    if (result.status === "floor") {
      // Una contribución concurrente bajó el saldo: el piso se reevalúa bajo el
      // lock de la transacción, no solo contra la lectura previa del dominio.
      throw new BadRequestException({
        message: "Validación fallida",
        errors: [
          {
            field: "amount",
            message:
              "Un aporte negativo no puede dejar el saldo por debajo de 0.",
          },
        ],
      });
    }

    return toContributionResponse(result.row);
  }

  async listContributions(
    userId: string,
    goalId: string,
  ): Promise<ContributionResponse[]> {
    const goal = await this.repository.findGoal(goalId, userId);
    if (!goal) {
      throw new NotFoundException("Meta no encontrada.");
    }
    const rows = await this.repository.listByGoal(goalId, userId);
    return rows.map(toContributionResponse);
  }
}

function toContributionResponse(row: ContributionRow): ContributionResponse {
  return {
    id: row.id,
    goalId: row.goal_id,
    amount: formatMoney(parseMoney(row.amount)),
    createdAt: row.created_at.toISOString(),
  };
}
