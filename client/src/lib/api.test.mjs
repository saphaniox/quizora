import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

// Exercise the actual client against Fastify, with database access isolated in memory.
process.env.NODE_ENV = "test";
const { createApp } = await import("../../../server/dist/index.js");
const { pool } = await import("../../../server/dist/db.js");
const progressModel = await import("../../../server/dist/models/progressModel.js");
const users = new Map();
const sessions = new Map();
const pushDevices = new Map();
const pushInbox = [];
const pushInboxDeliveries = new Set();
const learnerSettings = new Map();
const progressRows = new Map();
pool.query = async (sql, values) => {
  if (sql.startsWith("INSERT INTO quiz_progress")) {
    const [
      userId,
      quizId,
      mode,
      seed,
      answers,
      flagged,
      currentIndex,
      elapsedSeconds,
      deviceLabel,
      challengeId,
    ] = values;
    const key = `${userId}:${quizId}:${challengeId}`;
    const previous = progressRows.get(key);
    const row = {
      user_id: userId,
      quiz_id: quizId,
      challenge_id: challengeId,
      mode,
      seed,
      answers: JSON.parse(answers),
      flagged: JSON.parse(flagged),
      current_index: currentIndex,
      elapsed_seconds: elapsedSeconds,
      version: (previous?.version ?? 0) + 1,
      device_label: deviceLabel,
      updated_at: new Date(),
    };
    progressRows.set(key, row);
    return { rows: [row] };
  }
  if (sql.startsWith("SELECT quiz_id, challenge_id")) {
    const rows = [...progressRows.values()].filter((row) =>
      values.length === 3
        ? row.user_id === values[0] && row.quiz_id === values[1] && row.challenge_id === values[2]
        : row.user_id === values[0],
    );
    return { rows };
  }
  if (sql.startsWith("DELETE FROM quiz_progress")) {
    progressRows.delete(`${values[0]}:${values[1]}:${values[2]}`);
    return { rows: [] };
  }
  if (sql.startsWith("INSERT INTO learner_settings")) {
    const [userId, weeklyGoal, reviewQueue] = values;
    const existing = learnerSettings.get(userId);
    learnerSettings.set(userId, {
      weekly_goal: weeklyGoal,
      activity_count: existing?.activity_count ?? 0,
      review_queue: JSON.parse(reviewQueue),
    });
    return { rows: [] };
  }
  if (sql.startsWith("SELECT weekly_goal, activity_count, review_queue")) {
    const row = learnerSettings.get(values[0]);
    return { rows: row ? [row] : [] };
  }
  if (sql.startsWith("SELECT weekly_goal, review_queue")) {
    const row = learnerSettings.get(values[0]);
    return { rows: row ? [row] : [] };
  }
  if (sql.startsWith("INSERT INTO users")) {
    const [id, email, phone_e164, password_hash, display_name] = values;
    if (
      [...users.values()].some((u) => (email ? u.email === email : u.phone_e164 === phone_e164))
    ) {
      throw Object.assign(new Error("Duplicate"), { code: "23505" });
    }
    const user = {
      id,
      email,
      phone_e164,
      password_hash,
      display_name,
      preferred_language: null,
      role: "user",
    };
    users.set(id, user);
    return { rows: [user] };
  }
  if (sql.startsWith("INSERT INTO sessions")) {
    sessions.set(values[0], values[1]);
    return { rows: [] };
  }
  if (sql.startsWith("INSERT INTO push_devices")) {
    pushDevices.set(values[0], { userId: values[1], enabled: true });
    return { rows: [] };
  }
  if (sql.startsWith("SELECT inbox.id")) {
    const [userId, token, limit] = values;
    const device = pushDevices.get(token);
    if (!device?.enabled || device.userId !== userId) return { rows: [] };
    return {
      rows: pushInbox
        .filter(
          (notification) =>
            notification.userId === userId &&
            !pushInboxDeliveries.has(`${notification.id}:${token}`),
        )
        .sort((left, right) => left.id.localeCompare(right.id))
        .slice(0, limit)
        .map(({ userId: _userId, ...notification }) => notification),
    };
  }
  if (sql.startsWith("INSERT INTO push_inbox_deliveries")) {
    const [userId, token, ids] = values;
    const device = pushDevices.get(token);
    if (device?.userId === userId) {
      for (const id of ids) {
        if (
          pushInbox.some((notification) => notification.id === id && notification.userId === userId)
        ) {
          pushInboxDeliveries.add(`${id}:${token}`);
        }
      }
    }
    return { rows: [] };
  }
  if (sql.startsWith("UPDATE users SET last_seen_at = NOW()")) {
    return { rows: [] };
  }
  if (sql.startsWith("UPDATE sessions")) {
    return { rows: [] };
  }
  if (sql.startsWith("WITH touched_session AS")) {
    return { rowCount: sessions.has(values[0]) ? 1 : 0, rows: [] };
  }
  if (sql.startsWith("UPDATE users SET preferred_language")) {
    const [tokenHash, language] = values;
    const userId = sessions.get(tokenHash);
    const user = users.get(userId);
    if (!user) return { rows: [] };
    user.preferred_language = language;
    return { rows: [user] };
  }
  if (sql.startsWith("INSERT INTO email_jobs")) {
    return { rows: [{ id: values[0] }] };
  }
  if (sql.startsWith("UPDATE email_jobs SET status = 'cancelled'")) {
    return { rows: [] };
  }
  if (sql.startsWith("SELECT id, email")) {
    return {
      rows: [...users.values()].filter(
        (u) => (values[0] && u.email === values[0]) || (values[1] && u.phone_e164 === values[1]),
      ),
    };
  }
  if (sql.startsWith("SELECT u.id")) {
    const user = users.get(sessions.get(values[0]));
    return { rows: user ? [user] : [] };
  }
  if (sql.startsWith("DELETE FROM sessions")) {
    sessions.delete(values[0]);
    return { rows: [] };
  }
  if (sql.startsWith("WITH logged_out AS")) {
    sessions.delete(values[0]);
    return { rows: [] };
  }
  throw new Error(`Unexpected database query: ${sql}`);
};
const app = await createApp();
const storage = new Map();
globalThis.window = {
  location: { protocol: "https:", hostname: "quitech.online" },
  localStorage: {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  },
};
let calls = [];
let failure = false;
const cookies = new Map();
globalThis.fetch = async (url, init) => {
  calls.push({ url, init });
  if (failure) throw new TypeError("Network unavailable");
  const target = new URL(url, "https://quitech.online");
  const path = target.pathname.startsWith("/api/") ? target.pathname.slice(4) : target.pathname;
  const headers = new Headers(init.headers);
  if (cookies.size && !headers.has("cookie")) {
    headers.set("cookie", [...cookies].map(([name, value]) => `${name}=${value}`).join("; "));
  }
  const result = await app.inject({
    method: init.method ?? "GET",
    url: `${path}${target.search}`,
    headers: Object.fromEntries(headers),
    ...(init.body ? { payload: init.body } : {}),
  });
  const setCookies = result.headers["set-cookie"];
  for (const setCookie of Array.isArray(setCookies) ? setCookies : setCookies ? [setCookies] : []) {
    const [pair = "", ...attributes] = setCookie.split(";");
    const separator = pair.indexOf("=");
    if (separator < 0) continue;
    const name = pair.slice(0, separator).trim();
    const value = pair.slice(separator + 1).trim();
    const expires = attributes.some((attribute) => /^max-age=0\b/i.test(attribute.trim()));
    if (!value || expires) cookies.delete(name);
    else cookies.set(name, value);
  }
  return new Response(result.body, { status: result.statusCode });
};
let source = await readFile(new URL("./api.ts", import.meta.url), "utf8");
source = source.replace(
  'import { Capacitor } from "@capacitor/core";',
  "const Capacitor = { isNativePlatform: () => globalThis.__quitechNativePlatform === true };",
);
source = source.replace(
  /import \{ loadApiCache[^;]+;/,
  "const loadApiCache = () => null; const saveApiCache = () => {};",
);
source = source.replaceAll("import.meta.env", "({})");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const api = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
globalThis.__quitechNativePlatform = false;

test("email and phone registration, sign in, current user, and logout", async () => {
  for (const contact of [{ email: "test@example.com" }, { phoneE164: "+256700000001" }]) {
    const payload = { ...contact, displayName: "Test User", password: "test-password-123" };
    const registered = await api.registerAccount(payload);
    assert.equal((await api.getCurrentUser()).user.id, registered.user.id);
    const before = calls.length;
    await assert.rejects(api.registerAccount(payload), /already registered/);
    assert.equal(calls.length - before, 1, "mutations must not be retried");
    await api.logoutAccount();
    assert.equal(calls.at(-1).init.headers.has("content-type"), false);
    assert.equal((await api.getCurrentUser()).user, null);
    await assert.rejects(
      api.loginAccount({
        identifier: contact.email ?? contact.phoneE164,
        password: "wrong-password",
      }),
      /Invalid/,
    );
    const signedIn = await api.loginAccount({
      identifier: contact.email ?? contact.phoneE164,
      password: payload.password,
    });
    assert.equal(signedIn.user.id, registered.user.id);
    assert.equal((await api.getCurrentUser()).user.id, registered.user.id);
    failure = true;
    await assert.rejects(api.logoutAccount(), /Network unavailable/);
    assert.ok(cookies.size, "failed logout retains the browser session for retry");
    failure = false;
    await api.logoutAccount();
    assert.equal(cookies.size, 0);
  }
});

test("saved quiz progress is isolated by friend-challenge id", async () => {
  const userId = "9aa6ad49-ff26-4d25-9c20-21414ad457e4";
  const base = {
    quizId: "practice-section",
    mode: 10,
    seed: "challenge-seed",
    answers: { question1: 1 },
    flagged: [],
    currentIndex: 1,
    elapsedSeconds: 30,
    deviceLabel: "Test device",
  };
  const firstChallenge = "14bc1b99-2d60-4e8f-a418-83a8e06c1e50";
  const secondChallenge = "3a60a27a-3262-4962-983a-05813ea48748";
  await progressModel.save(userId, { ...base, challengeId: firstChallenge });
  await progressModel.save(userId, {
    ...base,
    challengeId: secondChallenge,
    seed: "different-seed",
  });
  await progressModel.save(userId, { ...base, seed: "global-seed" });

  assert.equal(
    (await progressModel.find(userId, base.quizId, firstChallenge)).seed,
    "challenge-seed",
  );
  assert.equal(
    (await progressModel.find(userId, base.quizId, secondChallenge)).seed,
    "different-seed",
  );
  assert.equal((await progressModel.find(userId, base.quizId)).seed, "global-seed");

  await progressModel.remove(userId, base.quizId, firstChallenge);
  assert.equal(await progressModel.find(userId, base.quizId, firstChallenge), null);
  assert.equal(
    (await progressModel.find(userId, base.quizId, secondChallenge)).seed,
    "different-seed",
  );
  await progressModel.remove(userId, base.quizId);
  assert.equal(await progressModel.find(userId, base.quizId), null);
  assert.equal(
    (await progressModel.find(userId, base.quizId, secondChallenge)).seed,
    "different-seed",
  );
});

test("bodyless DELETE reaches authorization instead of JSON parser failure", async () => {
  await assert.rejects(api.deleteAccountProgress("example"), /Sign in to clear saved progress/);
  assert.equal(calls.at(-1).init.headers.has("content-type"), false);
});

test("account learning settings sync and reject invalid weekly goals", async () => {
  const registered = await api.registerAccount({
    email: "learning-settings@example.com",
    displayName: "Learning Settings",
    password: "learning-settings-password",
  });
  const initial = await api.getLearnerSettings();
  assert.equal(initial.settings.weeklyGoal, 3);
  assert.deepEqual(initial.settings.reviewQueue, []);

  const question = {
    quizId: "practice-section",
    quizTitle: "Practice section",
    questionId: "question-1",
    text: "Which answer is correct?",
    options: ["Correct", "Incorrect"],
    correctOptionIndex: 0,
    explanation: "The first option is correct.",
    dueAt: new Date().toISOString(),
    intervalDays: 0,
    reviewCount: 0,
  };
  await api.saveLearnerSettings({ weeklyGoal: 5, reviewQueue: [question] });
  const synced = await api.getLearnerSettings();
  assert.equal(synced.settings.weeklyGoal, 5);
  assert.deepEqual(synced.settings.reviewQueue, [question]);

  await assert.rejects(
    api.saveLearnerSettings({ weeklyGoal: 99, reviewQueue: [] }),
    /Invalid learning settings/,
  );
  assert.equal(registered.user.displayName, "Learning Settings");
});

test("language preference is validated and persisted on the signed-in account", async () => {
  assert.equal((await api.getCurrentUser()).user.preferredLanguage, null);

  await api.saveLanguagePreference("fr");
  assert.equal((await api.getCurrentUser()).user.preferredLanguage, "fr");

  await assert.rejects(api.saveLanguagePreference("xx"), /supported language/);
});

test("native authentication stores and sends bearer tokens", async () => {
  globalThis.__quitechNativePlatform = true;
  window.location = { protocol: "capacitor:", hostname: "localhost" };

  try {
    const registered = await api.registerAccount({
      email: "native-test@example.com",
      displayName: "Native Test",
      password: "native-test-password",
    });
    assert.ok(registered.token);
    assert.equal(storage.get("quitech-session-token"), registered.token);

    await api.getCurrentUser();
    assert.equal(calls.at(-1).init.headers.get("authorization"), `Bearer ${registered.token}`);

    await api.logoutAccount();
    assert.equal(calls.at(-1).init.headers.get("authorization"), `Bearer ${registered.token}`);
    assert.equal(storage.has("quitech-session-token"), false);
  } finally {
    globalThis.__quitechNativePlatform = false;
    window.location = { protocol: "https:", hostname: "quitech.online" };
  }
});

test("anonymous visitors can register a web push device", async () => {
  const token = "anonymous-web-push-device-token";
  cookies.delete("quitech_session");
  try {
    await api.registerPushDevice(token, "web");
    assert.deepEqual(pushDevices.get(token), { userId: null, enabled: true });
  } finally {
    pushDevices.delete(token);
  }
});

test("push inbox returns and acknowledges a backlog in batches of up to 100 per device", async () => {
  const userId = randomUUID();
  const sessionToken = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(sessionToken).digest("hex");
  users.set(userId, {
    id: userId,
    email: "push-inbox@example.com",
    phone_e164: null,
    display_name: "Push Inbox",
    preferred_language: null,
    role: "user",
    must_change_password: false,
  });
  sessions.set(tokenHash, userId);
  cookies.set("quitech_session", sessionToken);
  const token = "web-push-device-token-for-backlog-test";
  try {
    await api.registerPushDevice(token, "web");

    for (let index = 1; index <= 101; index += 1) {
      pushInbox.push({
        id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
        userId,
        title: `Notification ${index}`,
        body: `Message ${index}`,
        url: null,
        type: "test",
        createdAt: new Date(),
      });
    }

    const firstBatch = await api.getPendingPushNotifications(token);
    assert.equal(firstBatch.notifications.length, 100);
    await api.acknowledgePushNotifications(
      token,
      firstBatch.notifications.map(({ id }) => id),
    );

    const remaining = await api.getPendingPushNotifications(token);
    assert.equal(remaining.notifications.length, 1);
    assert.equal(remaining.notifications[0]?.title, "Notification 101");
  } finally {
    users.delete(userId);
    sessions.delete(tokenHash);
    cookies.delete("quitech_session");
    for (let index = pushInbox.length - 1; index >= 0; index -= 1) {
      if (pushInbox[index]?.userId === userId) pushInbox.splice(index, 1);
    }
    for (const key of pushInboxDeliveries) {
      if (key.endsWith(`:${token}`)) pushInboxDeliveries.delete(key);
    }
    pushDevices.delete(token);
  }
});

test("Fastify reproduces original empty JSON logout failure", async () => {
  const result = await app.inject({
    method: "POST",
    url: "/auth/logout",
    headers: { "content-type": "application/json" },
  });
  assert.equal(result.statusCode, 400);
  assert.equal(result.json().code, "FST_ERR_CTP_EMPTY_JSON_BODY");
});

test("web proxy forwards credentials, JSON, empty requests, and cookies", async () => {
  const proxySource = (
    await readFile(new URL("./api-proxy.server.ts", import.meta.url), "utf8")
  ).replaceAll("import.meta.env", "({})");
  const proxyCode = ts.transpileModule(proxySource, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const { proxyApiRequest } = await import(
    `data:text/javascript;base64,${Buffer.from(proxyCode).toString("base64")}`
  );
  const originalFetch = globalThis.fetch;
  const originalBase = process.env.SERVER_API_URL;
  process.env.SERVER_API_URL = "http://localhost:3001";
  try {
    globalThis.fetch = async (url, init) => {
      assert.equal(new URL(url).pathname, "/auth/login");
      assert.equal(init.headers.get("authorization"), "Bearer test-token");
      assert.deepEqual(JSON.parse(new TextDecoder().decode(init.body)), {
        identifier: "test@example.com",
        password: "example-password",
      });
      return new Response(JSON.stringify({ user: { id: "test" } }), {
        headers: { "set-cookie": "session=test; Domain=api.example.com; HttpOnly; Path=/" },
      });
    };
    const response = await proxyApiRequest(
      new Request("https://example.com/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: "Bearer test-token" },
        body: JSON.stringify({ identifier: "test@example.com", password: "example-password" }),
      }),
      "/auth/login",
    );
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.headers.get("set-cookie"), "session=test; HttpOnly; Path=/");
    globalThis.fetch = async (url, init) => {
      assert.equal(init.headers.has("content-type"), false);
      assert.equal(init.body, undefined);
      return new Response('{"ok":true}');
    };
    assert.equal(
      (
        await proxyApiRequest(
          new Request("https://example.com/api/auth/logout", {
            method: "POST",
            headers: { "content-type": "application/json" },
          }),
          "/auth/logout",
        )
      ).status,
      200,
    );
  } finally {
    globalThis.fetch = originalFetch;
    if (originalBase === undefined) delete process.env.SERVER_API_URL;
    else process.env.SERVER_API_URL = originalBase;
  }
});

test.after(async () => {
  await app.close();
  await pool.end();
});
