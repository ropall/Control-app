import { Pool } from "pg";

/**
 * Pool de conexiones a Postgres compartido por la app. Se configura con la
 * variable de entorno `DATABASE_URL`.
 *
 * Importante para el dinero: `node-postgres` devuelve `NUMERIC` como string
 * (no como float de JS), preservando la precisión decimal. El dominio lo
 * convierte a `bigint` de unidades mínimas vía `parseMoney`.
 */
export function createPool(databaseUrl = process.env.DATABASE_URL): Pool {
  if (!databaseUrl) {
    throw new Error("DATABASE_URL no está configurada.");
  }
  return new Pool({ connectionString: databaseUrl });
}

/** Token de inyección de dependencias para el pool de Postgres. */
export const PG_POOL = Symbol("PG_POOL");
