import {
  createParamDecorator,
  type ExecutionContext,
} from "@nestjs/common";
import type { Request } from "express";

/**
 * Extrae el `user_id` que pobló `UserContextMiddleware` en la request.
 * Uso: `@UserId() userId: string` en los handlers del controller.
 */
export const UserId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<Request>();
    return request.userId;
  },
);
