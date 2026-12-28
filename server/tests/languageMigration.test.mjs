import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const migrationsDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "migrations",
);

test("Luganda is added by a new migration after the original language constraint", () => {
  const migrations = readdirSync(migrationsDirectory)
    .filter((name) => name.endsWith(".sql"))
    .sort();
  const originalIndex = migrations.indexOf("023_user_language_preference.sql");
  const previousIndex = migrations.indexOf("025_push_notification_inbox.sql");
  const updateIndex = migrations.indexOf("026_expand_preferred_language_check.sql");

  assert.notEqual(originalIndex, -1);
  assert.notEqual(previousIndex, -1);
  assert.notEqual(updateIndex, -1);
  assert.ok(updateIndex > originalIndex);
  assert.equal(updateIndex, previousIndex + 1);

  const sql = readFileSync(
    path.join(migrationsDirectory, "026_expand_preferred_language_check.sql"),
    "utf8",
  );
  assert.match(sql, /DROP CONSTRAINT IF EXISTS users_preferred_language_check/i);
  assert.match(
    sql,
    /CHECK\s*\(preferred_language IN \('en', 'sw', 'fr', 'es', 'pt', 'lg'\)\)/i,
  );
});
