import { Global, Module, type OnApplicationShutdown } from "@nestjs/common";
import { Inject } from "@nestjs/common";
import type { Pool } from "pg";

import { createPool, PG_POOL } from "./pool";

/**
 * Provee el pool de Postgres a toda la app (global) y lo cierra ordenadamente
 * al apagar.
 */
@Global()
@Module({
  providers: [
    {
      provide: PG_POOL,
      useFactory: (): Pool => createPool(),
    },
  ],
  exports: [PG_POOL],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}
