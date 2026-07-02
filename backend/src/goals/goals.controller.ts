import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";

import { UserId } from "../common/user-id.decorator";
import type { CreateGoalDto } from "./dto/create-goal.dto";
import type { ReactivateGoalDto } from "./dto/reactivate-goal.dto";
import type { UpdateGoalDto } from "./dto/update-goal.dto";
import type { GoalResponse, PaginatedGoalsResponse } from "./goal.types";
import { GoalsService } from "./goals.service";

@Controller("v1/goals")
export class GoalsController {
  constructor(private readonly goals: GoalsService) {}

  @Post()
  create(
    @UserId() userId: string,
    @Body() dto: CreateGoalDto,
  ): Promise<GoalResponse> {
    return this.goals.createGoal(userId, dto);
  }

  @Get()
  list(
    @UserId() userId: string,
    @Query("status") status = "active",
    @Query("cursor") cursor?: string,
    @Query("limit") limit?: string,
  ): Promise<GoalResponse[] | PaginatedGoalsResponse> {
    if (status === "active") {
      return this.goals.listActiveGoals(userId);
    }
    if (status === "achieved") {
      return this.goals.listAchievedGoals(userId, cursor, limit);
    }
    if (status === "abandoned") {
      return this.goals.listAbandonedGoals(userId, cursor, limit);
    }
    throw new BadRequestException(
      `status='${status}' aún no está soportado; usa status=active|achieved|abandoned.`,
    );
  }

  @Patch(":id")
  update(
    @UserId() userId: string,
    @Param("id") id: string,
    @Body() dto: UpdateGoalDto,
  ): Promise<GoalResponse> {
    return this.goals.updateGoal(userId, id, dto);
  }

  @Delete(":id")
  @HttpCode(204)
  remove(
    @UserId() userId: string,
    @Param("id") id: string,
  ): Promise<void> {
    return this.goals.deleteGoal(userId, id);
  }

  @Post(":id/abandon")
  @HttpCode(200)
  abandon(
    @UserId() userId: string,
    @Param("id") id: string,
  ): Promise<GoalResponse> {
    return this.goals.abandonGoal(userId, id);
  }

  @Post(":id/reactivate")
  @HttpCode(200)
  reactivate(
    @UserId() userId: string,
    @Param("id") id: string,
    @Body() dto: ReactivateGoalDto,
  ): Promise<GoalResponse> {
    return this.goals.reactivateGoal(userId, id, dto);
  }
}
