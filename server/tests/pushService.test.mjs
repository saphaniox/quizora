import assert from "node:assert/strict";
import test from "node:test";

import { verifyFirebaseAdmin } from "../dist/services/pushService.js";

const envKeys = [
  "FIREBASE_PROJECT_ID",
  "FIREBASE_CLIENT_EMAIL",
  "FIREBASE_PRIVATE_KEY",
  "FIREBASE_SERVICE_ACCOUNT_JSON",
];
const originalEnv = Object.fromEntries(
  envKeys.map((key) => [key, process.env[key]]),
);

test.after(() => {
  for (const key of envKeys) {
    if (originalEnv[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnv[key];
  }
});

test("Firebase reports the separate environment variables needed when unconfigured", async () => {
  for (const key of envKeys) delete process.env[key];

  const status = await verifyFirebaseAdmin();

  assert.equal(status.configured, false);
  assert.equal(status.verified, null);
  assert.match(status.error, /FIREBASE_PROJECT_ID/);
  assert.match(status.error, /FIREBASE_CLIENT_EMAIL/);
  assert.match(status.error, /FIREBASE_PRIVATE_KEY/);
});

test("Firebase reports missing individual credentials without attempting verification", async () => {
  for (const key of envKeys) delete process.env[key];
  process.env["FIREBASE_PROJECT_ID"] = "quitech";

  const status = await verifyFirebaseAdmin();

  assert.equal(status.configured, true);
  assert.equal(status.verified, false);
  assert.equal(status.projectId, "quitech");
  assert.match(status.error, /FIREBASE_CLIENT_EMAIL/);
  assert.match(status.error, /FIREBASE_PRIVATE_KEY/);
});
