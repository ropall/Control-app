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
import type { UpdateGoalDto } from "./dto/update-goal.dto";
import type { GoalResponse } from "./goal.types";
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
  ): Promise<GoalResponse[]> {
    if (status !== "active") {
      throw new BadRequestException(
        `status='${status}' aún no está soportado; usa status=active.`,
      );
    }
    return this.goals.listActiveGoals(userId);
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
}
