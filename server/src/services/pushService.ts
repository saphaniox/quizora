import { randomUUID } from "node:crypto";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { pool } from "../db.js";

type ServiceAccountConfig = {
  project_id: string;
  client_email: string;
  private_key: string;
};

type ServiceAccountResult = {
  configured: boolean;
  account: ServiceAccountConfig | null;
  projectId: string | null;
  error: string | null;
};

export interface FirebaseAdminStatus {
  configured: boolean;
  verified: boolean | null;
  projectId: string | null;
  error: string | null;
}

type PushJob = {
  id: string;
  userId: string;
  title: string;
  body: string;
  url: string | null;
  type: string;
  attempts: number;
};

let workerTimer: NodeJS.Timeout | null = null;

function serviceAccountFromEnvironment(): ServiceAccountResult {
  const projectId = process.env["FIREBASE_PROJECT_ID"]?.trim() ?? "";
  const clientEmail = process.env["FIREBASE_CLIENT_EMAIL"]?.trim() ?? "";
  const privateKey = process.env["FIREBASE_PRIVATE_KEY"]?.trim() ?? "";
  const hasIndividualCredentials = Boolean(
    projectId || clientEmail || privateKey,
  );

  if (hasIndividualCredentials) {
    const missing = [
      !projectId ? "FIREBASE_PROJECT_ID" : null,
      !clientEmail ? "FIREBASE_CLIENT_EMAIL" : null,
      !privateKey ? "FIREBASE_PRIVATE_KEY" : null,
    ].filter(Boolean);
    if (missing.length > 0) {
      return {
        configured: true,
        account: null,
        projectId: projectId || null,
        error: `Missing Firebase service-account variables: ${missing.join(", ")}.`,
      };
    }
    return {
      configured: true,
      account: {
        project_id: projectId,
        client_email: clientEmail,
        private_key: privateKey.replace(/\\n/g, "\n"),
      },
      projectId,
      error: null,
    };
  }

  const value = process.env["FIREBASE_SERVICE_ACCOUNT_JSON"]?.trim();
  if (!value) {
    return {
      configured: false,
      account: null,
      projectId: null,
      error:
        "Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY.",
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return {
      configured: true,
      account: null,
      projectId: null,
      error: "FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON.",
    };
  }

  if (
    !parsed ||
    typeof parsed !== "object" ||
    !("project_id" in parsed) ||
    !("client_email" in parsed) ||
    !("private_key" in parsed) ||
    typeof parsed.project_id !== "string" ||
    typeof parsed.client_email !== "string" ||
    typeof parsed.private_key !== "string" ||
    !parsed.project_id.trim() ||
    !parsed.client_email.trim() ||
    !parsed.private_key.trim()
  ) {
    return {
      configured: true,
      account: null,
      projectId: null,
      error:
        "Firebase service account must include project_id, client_email, and private_key.",
    };
  }

  return {
    configured: true,
    account: {
      project_id: parsed.project_id.trim(),
      client_email: parsed.client_email.trim(),
      private_key: parsed.private_key.replace(/\\n/g, "\n"),
    },
    projectId: parsed.project_id.trim(),
    error: null,
  };
}

function firebaseApp(): App | null {
  const result = serviceAccountFromEnvironment();
  if (!result.account) {
    if (result.configured)
      throw new Error(result.error ?? "Firebase credentials are invalid.");
    return null;
  }
  if (getApps()[0]) return getApps()[0]!;

  const serviceAccount = result.account;
  return initializeApp({
    credential: cert({
      projectId: serviceAccount.project_id,
      clientEmail: serviceAccount.client_email,
      privateKey: serviceAccount.private_key,
    }),
  });
}

export async function verifyFirebaseAdmin(): Promise<FirebaseAdminStatus> {
  const result = serviceAccountFromEnvironment();
  if (!result.configured) {
    return {
      configured: false,
      verified: null,
      projectId: null,
      error: result.error,
    };
  }
  if (!result.account) {
    return {
      configured: true,
      verified: false,
      projectId: result.projectId,
      error: result.error,
    };
  }

  try {
    const app = firebaseApp();
    const accessToken = await app?.options.credential?.getAccessToken();
    if (!accessToken?.access_token) {
      return {
        configured: true,
        verified: false,
        projectId: result.projectId,
        error: "Firebase Admin did not return an access token.",
      };
    }
    return {
      configured: true,
      verified: true,
      projectId: result.projectId,
      error: null,
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Firebase credential verification failed.";
    return {
      configured: true,
      verified: false,
      projectId: result.projectId,
      error: message
        .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, "[redacted email]")
        .replace(/ya29\.[\w-]+/g, "[redacted token]")
        .replace(/[\r\n]+/g, " ")
        .slice(0, 300),
    };
  }
}

export async function sendPushNotification(input: {
  title: string;
  body: string;
  url?: string | undefined;
  type?: string | undefined;
}): Promise<{
  recipients: number;
  sent: number;
  failed: number;
  configured: boolean;
}> {
  const app = firebaseApp();
  if (!app) return { recipients: 0, sent: 0, failed: 0, configured: false };

  const result = await pool.query<{ token: string }>(
    `SELECT devices.token FROM push_devices devices
     LEFT JOIN users ON users.id = devices.user_id
     WHERE devices.enabled = TRUE
       AND (devices.user_id IS NULL OR users.push_notifications_enabled = TRUE)
     ORDER BY devices.updated_at DESC`,
  );
  return sendToTokens(app, result.rows.map((row) => row.token), input);
}

export async function sendUserPushNotification(
  userId: string,
  input: {
    title: string;
    body: string;
    url?: string | undefined;
    type?: string | undefined;
  },
): Promise<void> {
  const app = firebaseApp();
  if (!app) return;

  const result = await pool.query<{ token: string }>(
    `SELECT devices.token FROM push_devices devices
     JOIN users ON users.id = devices.user_id
     WHERE devices.user_id = $1 AND devices.enabled = TRUE
       AND users.push_notifications_enabled = TRUE
     ORDER BY devices.updated_at DESC`,
    [userId],
  );
  await sendToTokens(app, result.rows.map((row) => row.token), input);
}

export async function schedulePushNotification(input: {
  userId: string;
  title: string;
  body: string;
  url: string;
  type: string;
  dedupeKey: string;
  scheduledFor: Date;
}): Promise<void> {
  await pool.query(
    `INSERT INTO push_jobs
       (id, user_id, title, body, url, type, dedupe_key, scheduled_for)
     SELECT $1, users.id, $3, $4, $5, $6, $7, $8
     FROM users
     WHERE users.id = $2 AND users.push_notifications_enabled = TRUE
     ON CONFLICT (dedupe_key) DO UPDATE
       SET title = EXCLUDED.title,
           body = EXCLUDED.body,
           url = EXCLUDED.url,
           type = EXCLUDED.type,
           scheduled_for = EXCLUDED.scheduled_for,
           status = 'pending',
           attempts = 0,
           last_error = NULL,
               updated_at = NOW()
             WHERE push_jobs.status IN ('pending', 'cancelled')`,
    [
      randomUUID(),
      input.userId,
      input.title,
      input.body,
      input.url,
      input.type,
      input.dedupeKey,
      input.scheduledFor,
    ],
  );
}

export async function cancelPushNotification(dedupeKey: string): Promise<void> {
  await pool.query(
    `UPDATE push_jobs SET status = 'cancelled', updated_at = NOW()
     WHERE dedupe_key = $1 AND status IN ('pending', 'processing')`,
    [dedupeKey],
  );
}

export async function cancelUserPushNotifications(userId: string): Promise<void> {
  await pool.query(
    `UPDATE push_jobs SET status = 'cancelled', updated_at = NOW()
     WHERE user_id = $1 AND status IN ('pending', 'processing')`,
    [userId],
  );
}

async function claimDuePushJobs(limit = 20): Promise<PushJob[]> {
  await pool.query(
    `UPDATE push_jobs SET status = 'pending', updated_at = NOW()
     WHERE status = 'processing' AND updated_at < NOW() - INTERVAL '15 minutes'`,
  );
  const result = await pool.query<PushJob>(
    `WITH due AS (
       SELECT id FROM push_jobs
       WHERE status = 'pending' AND scheduled_for <= NOW()
       ORDER BY scheduled_for, created_at
       FOR UPDATE SKIP LOCKED
       LIMIT $1
     )
     UPDATE push_jobs jobs
     SET status = 'processing', attempts = jobs.attempts + 1, updated_at = NOW()
     FROM due WHERE jobs.id = due.id
     RETURNING jobs.id, jobs.user_id AS "userId", jobs.title, jobs.body,
       jobs.url, jobs.type, jobs.attempts`,
    [Math.min(Math.max(limit, 1), 100)],
  );
  return result.rows;
}

async function finishPushJob(
  id: string,
  attempts: number,
  error?: unknown,
): Promise<void> {
  const retry = error !== undefined && attempts < 4;
  const status = error === undefined ? "sent" : retry ? "pending" : "failed";
  await pool.query(
    `UPDATE push_jobs
     SET status = $2,
         scheduled_for = CASE WHEN $2 = 'pending'
           THEN NOW() + ($3 * INTERVAL '1 minute') ELSE scheduled_for END,
         last_error = $4,
         updated_at = NOW()
     WHERE id = $1`,
    [id, status, Math.min(60, 2 ** Math.max(attempts, 1)),
      error instanceof Error ? error.message.slice(0, 1000) : error ? String(error).slice(0, 1000) : null],
  );
}

export async function processPushQueue(limit = 20): Promise<void> {
  if (!firebaseApp()) return;
  const jobs = await claimDuePushJobs(limit);
  for (const job of jobs) {
    try {
      await sendUserPushNotification(job.userId, {
        title: job.title,
        body: job.body,
        url: job.url ?? undefined,
        type: job.type,
      });
      await finishPushJob(job.id, job.attempts);
    } catch (error) {
      await finishPushJob(job.id, job.attempts, error);
    }
  }
}

export function startPushWorker(log?: {
  error: (error: unknown, message: string) => void;
}): () => void {
  if (workerTimer || process.env["NODE_ENV"] === "test") return () => undefined;
  const run = () => {
    void processPushQueue().catch((error: unknown) =>
      log?.error(error, "Could not process push notification queue"),
    );
  };
  workerTimer = setInterval(run, 60_000);
  workerTimer.unref();
  run();
  return () => {
    if (workerTimer) clearInterval(workerTimer);
    workerTimer = null;
  };
}

async function sendToTokens(
  app: App,
  tokens: string[],
  input: {
    title: string;
    body: string;
    url?: string | undefined;
    type?: string | undefined;
  },
): Promise<{ recipients: number; sent: number; failed: number; configured: true }> {
  let sent = 0;
  let failed = 0;
  const invalidTokens: string[] = [];

  for (let index = 0; index < tokens.length; index += 500) {
    const batch = tokens.slice(index, index + 500);
    const response = await getMessaging(app).sendEachForMulticast({
      tokens: batch,
      notification: { title: input.title, body: input.body },
      data:
        input.url || input.type
          ? {
              ...(input.url ? { url: input.url } : {}),
              ...(input.type ? { type: input.type } : {}),
            }
          : undefined,
      android: {
        priority: "high",
        notification: { channelId: "quitech_updates" },
      },
    });
    sent += response.successCount;
    failed += response.failureCount;
    response.responses.forEach((item, responseIndex) => {
      const code = item.error?.code;
      if (
        code === "messaging/registration-token-not-registered" ||
        code === "messaging/invalid-registration-token"
      ) {
        invalidTokens.push(batch[responseIndex]!);
      }
    });
  }

  if (invalidTokens.length) {
    await pool.query("DELETE FROM push_devices WHERE token = ANY($1::text[])", [
      invalidTokens,
    ]);
  }
  return { recipients: tokens.length, sent, failed, configured: true };
}
