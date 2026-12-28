import assert from "node:assert/strict";
import test from "node:test";

const { pool } = await import("../dist/db.js");
const { getPreferredLanguage } = await import(
  "../dist/models/emailNotificationModel.js"
);
const { localizeEmailCopy } = await import("../dist/email/layout.js");
const originalQuery = pool.query;

test.after(() => {
  pool.query = originalQuery;
});

test("email language lookup returns only supported account preferences", async () => {
  pool.query = async (_query, [userId]) => ({
    rows:
      userId === "french-user"
        ? [{ preferred_language: "fr" }]
        : userId === "luganda-user"
          ? [{ preferred_language: "lg" }]
          : userId === "unsupported-user"
            ? [{ preferred_language: "de" }]
            : [],
  });

  assert.equal(await getPreferredLanguage("french-user"), "fr");
  assert.equal(await getPreferredLanguage("luganda-user"), "lg");
  assert.equal(await getPreferredLanguage("unsupported-user"), null);
  assert.equal(await getPreferredLanguage("unset-user"), null);
});

test("email copy safely falls back to English for Luganda", () => {
  assert.equal(localizeEmailCopy("Need a hand?", "lg"), "Need a hand?");
});
