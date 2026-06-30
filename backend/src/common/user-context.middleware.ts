import type { Request, Response, NextFunction } from "express";
import { Injectable, type NestMiddleware } from "@nestjs/common";

/**
 * Autenticación delegada (PRD "Arquitectura"): este servicio NO gestiona login.
 * En Fase 1 el `user_id` se inyecta desde la cabecera `x-user-id` o, en su
 * ausencia, se usa un valor fijo de desarrollo. Un gateway externo validará el
 * token y poblará la cabecera en producción.
 */
export const DEV_USER_ID = "dev-user-0001";

declare module "express-serve-static-core" {
  interface Request {
    userId: string;
  }
}

@Injectable()
export class UserContextMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction): void {
    const header = req.header("x-user-id");
    req.userId = header && header.trim().length > 0 ? header.trim() : DEV_USER_ID;
    next();
  }
}
