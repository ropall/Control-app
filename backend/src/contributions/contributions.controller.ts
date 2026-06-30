import { Body, Controller, Get, Param, Post } from "@nestjs/common";

import { UserId } from "../common/user-id.decorator";
import type { ContributionResponse } from "./contribution.types";
import { ContributionsService } from "./contributions.service";
import type { CreateContributionDto } from "./dto/create-contribution.dto";

@Controller("v1/goals/:goalId/contributions")
export class ContributionsController {
  constructor(private readonly contributions: ContributionsService) {}

  @Post()
  create(
    @UserId() userId: string,
    @Param("goalId") goalId: string,
    @Body() dto: CreateContributionDto,
  ): Promise<ContributionResponse> {
    return this.contributions.addContribution(userId, goalId, dto);
  }

  @Get()
  list(
    @UserId() userId: string,
    @Param("goalId") goalId: string,
  ): Promise<ContributionResponse[]> {
    return this.contributions.listContributions(userId, goalId);
  }
}
