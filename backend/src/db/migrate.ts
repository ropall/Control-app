import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

import { createPool } from "./pool";

/**
 * Runner de migraciones mínimo: aplica en orden los `.sql` de `migrations/`
 * que aún no figuran en la tabla `schema_migrations`. Idempotente.
 */
async function run(): Promise<void> {
  const migrationsDir = join(__dirname, "migrations");
  const pool = createPool();

  try {
    await pool.query(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
         name       TEXT PRIMARY KEY,
         applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
       )`,
    );

    const files = (await readdir(migrationsDir))
      .filter((f) => f.endsWith(".sql"))
      .sort();

    for (const file of files) {
      const already = await pool.query(
        "SELECT 1 FROM schema_migrations WHERE name = $1",
        [file],
      );
      if (already.rowCount && already.rowCount > 0) {
        console.log(`= ${file} (ya aplicada)`);
        continue;
      }

      const sql = await readFile(join(migrationsDir, file), "utf8");
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(sql);
        await client.query(
          "INSERT INTO schema_migrations (name) VALUES ($1)",
          [file],
        );
        await client.query("COMMIT");
        console.log(`+ ${file} aplicada`);
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }
    }
  } finally {
    await pool.end();
  }
}

run().catch((err) => {
  console.error("Fallo en la migración:", err);
  process.exit(1);
});
