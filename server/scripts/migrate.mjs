import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const { Client } = pg;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const migrationsDir = path.join(root, "migrations");

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required to run migrations.");
  process.exit(1);
}

const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.PGSSL === "true" ? { rejectUnauthorized: false } : undefined,
});

await client.connect();

try {
  await client.query("SELECT pg_advisory_lock(74217, 1)");
  await client.query(`
    CREATE TABLE IF NOT EXISTS quitech_schema_migrations (
      migration_name TEXT PRIMARY KEY,
      checksum TEXT NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  const files = (await readdir(migrationsDir))
    .filter((file) => file.endsWith(".sql"))
    .sort();
  const appliedResult = await client.query(
    "SELECT migration_name, checksum FROM quitech_schema_migrations",
  );
  const appliedMigrations = new Map(
    appliedResult.rows.map(({ migration_name, checksum }) => [
      migration_name,
      checksum,
    ]),
  );
  let appliedCount = 0;

  for (const file of files) {
    const sql = await readFile(path.join(migrationsDir, file), "utf8");
    const checksum = createHash("sha256")
      .update(sql.replace(/\r\n/g, "\n"))
      .digest("hex");
    const appliedChecksum = appliedMigrations.get(file);

    if (appliedChecksum) {
      if (appliedChecksum !== checksum) {
        throw new Error(
          `Migration ${file} has changed after it was applied. Add a new migration instead.`,
        );
      }
      continue;
    }

    console.log(`Applying migration ${file}`);
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query(
        "INSERT INTO quitech_schema_migrations (migration_name, checksum) VALUES ($1, $2)",
        [file, checksum],
      );
      await client.query("COMMIT");
      appliedCount += 1;
    } catch (error) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error(`Could not roll back migration ${file}.`, rollbackError);
      }
      throw error;
    }
  }

  console.log(
    appliedCount === 0
      ? "Database schema is up to date."
      : `Applied ${appliedCount} migration${appliedCount === 1 ? "" : "s"}.`,
  );
} finally {
  await client.end();
}
