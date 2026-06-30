import {
  Module,
  type MiddlewareConsumer,
  type NestModule,
} from "@nestjs/common";

import { UserContextMiddleware } from "./common/user-context.middleware";
import { DatabaseModule } from "./db/database.module";
import { GoalsModule } from "./goals/goals.module";

@Module({
  imports: [DatabaseModule, GoalsModule],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    // Inyecta el user_id en todas las rutas (autenticación delegada, Fase 1).
    consumer.apply(UserContextMiddleware).forRoutes("*");
  }
}
