import {
  createHash,
  randomBytes,
  randomUUID,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { pool } from "../db.js";
import type { Language } from "../language.js";

const scrypt = promisify(scryptCallback);
const configuredSessionDays = Number.parseInt(process.env["SESSION_DAYS"] ?? "365", 10);
const SESSION_DAYS =
  Number.isFinite(configuredSessionDays) && configuredSessionDays > 0
    ? Math.min(configuredSessionDays, 3650)
    : 365;

export type UserRole = "user" | "admin";
export type User = {
  id: string;
  email: string | null;
  phoneE164: string | null;
  displayName: string;
  preferredLanguage: Language | null;
  role: UserRole;
  mustChangePassword: boolean;
};

type UserRow = {
  id: string;
  email: string | null;
  phone_e164: string | null;
  display_name: string;
  preferred_language: Language | null;
  role: string;
  must_change_password: boolean;
};

function toUser(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    phoneE164: row.phone_e164,
    displayName: row.display_name,
    preferredLanguage: row.preferred_language,
    role: row.role === "admin" ? "admin" : "user",
    mustChangePassword: row.must_change_password,
  };
}

function normalizePhone(value: string): string | null {
  const phone = value.trim().replace(/[().\s-]/g, "");
  return /^\+[1-9]\d{7,14}$/.test(phone) ? phone : null;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return `${salt}:${derived.toString("hex")}`;
}

async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const [salt, value] = stored.split(":");
  if (!salt || !value) return false;
  const expected = Buffer.from(value, "hex");
  const actual = (await scrypt(password, salt, expected.length)) as Buffer;
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function register(
  contact: { email?: string | undefined; phoneE164?: string | undefined },
  password: string,
  displayName: string,
): Promise<{ user: User; token: string }> {
  const passwordHash = await hashPassword(password);
  const id = randomUUID();
  const email = contact.email?.trim().toLowerCase() || null;
  const phoneE164 = contact.phoneE164
    ? normalizePhone(contact.phoneE164)
    : null;
  const result = await pool.query<UserRow>(
    "INSERT INTO users (id, email, phone_e164, password_hash, display_name) VALUES ($1, $2, $3, $4, $5) RETURNING id, email, phone_e164, display_name, preferred_language, role, must_change_password",
    [id, email, phoneE164, passwordHash, displayName],
  );
  return createSession(toUser(result.rows[0]));
}

export async function login(
  identifier: string,
  password: string,
): Promise<{ user: User; token: string } | null> {
  const trimmedIdentifier = identifier.trim();
  const email = trimmedIdentifier.includes("@")
    ? trimmedIdentifier.toLowerCase()
    : null;
  const phoneE164 = normalizePhone(trimmedIdentifier);
  const result = await pool.query<UserRow & { password_hash: string }>(
    "SELECT id, email, phone_e164, password_hash, display_name, preferred_language, role, must_change_password FROM users WHERE ($1::text IS NOT NULL AND email = $1) OR ($2::text IS NOT NULL AND phone_e164 = $2)",
    [email, phoneE164],
  );
  const row = result.rows[0];
  if (!row || !(await verifyPassword(password, row.password_hash))) return null;
  return createSession(toUser(row));
}

export async function setTemporaryPassword(
  userId: string,
): Promise<string | null> {
  const temporaryPassword = randomBytes(9).toString("base64url");
  const passwordHash = await hashPassword(temporaryPassword);
  const result = await pool.query(
    "UPDATE users SET password_hash = $2, must_change_password = TRUE WHERE id = $1",
    [userId, passwordHash],
  );
  return result.rowCount === 1 ? temporaryPassword : null;
}

export async function changeCurrentPassword(
  token: string | undefined,
  currentPassword: string,
  nextPassword: string,
): Promise<boolean> {
  if (!token) return false;
  const result = await pool.query<{ password_hash: string }>(
    `SELECT u.password_hash FROM users u
     JOIN sessions s ON s.user_id = u.id
     WHERE s.token_hash = $1 AND s.expires_at > NOW()`,
    [hashToken(token)],
  );
  const row = result.rows[0];
  if (!row || !(await verifyPassword(currentPassword, row.password_hash)))
    return false;
  const passwordHash = await hashPassword(nextPassword);
  await pool.query(
    `UPDATE users SET password_hash = $2, must_change_password = FALSE
     WHERE id = (SELECT user_id FROM sessions WHERE token_hash = $1 AND expires_at > NOW())`,
    [hashToken(token), passwordHash],
  );
  return true;
}

async function createSession(
  user: User,
): Promise<{ user: User; token: string }> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await pool.query(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)",
    [hashToken(token), user.id, expires],
  );
  await pool.query("UPDATE users SET last_seen_at = NOW() WHERE id = $1", [
    user.id,
  ]);
  return { user, token };
}

export async function getUser(token: string | undefined): Promise<User | null> {
  if (!token) return null;
  await pool.query(
    `UPDATE sessions
     SET expires_at = NOW() + ($2 * INTERVAL '1 day'),
         last_seen_at = NOW()
     WHERE token_hash = $1 AND expires_at > NOW()`,
    [hashToken(token), SESSION_DAYS],
  );
  const result = await pool.query<UserRow>(
    "SELECT u.id, u.email, u.phone_e164, u.display_name, u.preferred_language, u.role, u.must_change_password FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > NOW()",
    [hashToken(token)],
  );
  const row = result.rows[0];
  return row ? toUser(row) : null;
}

export async function touchSession(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const result = await pool.query(
    `WITH touched_session AS (
       UPDATE sessions
       SET last_seen_at = NOW(),
           expires_at = GREATEST(
             expires_at,
             NOW() + ($2 * INTERVAL '1 day')
           )
       WHERE token_hash = $1 AND expires_at > NOW()
       RETURNING user_id, last_seen_at
     )
     UPDATE users AS u
     SET last_seen_at = GREATEST(
       COALESCE(u.last_seen_at, touched_session.last_seen_at),
       touched_session.last_seen_at
     )
     FROM touched_session
     WHERE u.id = touched_session.user_id`,
    [hashToken(token), SESSION_DAYS],
  );
  return result.rowCount === 1;
}

export async function updateCurrentUser(
  token: string | undefined,
  displayName: string,
): Promise<User | null> {
  if (!token) return null;
  const result = await pool.query<UserRow>(
    `UPDATE users SET display_name = $2
     WHERE id = (SELECT user_id FROM sessions WHERE token_hash = $1 AND expires_at > NOW())
     RETURNING id, email, phone_e164, display_name, preferred_language, role, must_change_password`,
    [hashToken(token), displayName.trim()],
  );
  return result.rows[0] ? toUser(result.rows[0]) : null;
}

export async function updatePreferredLanguage(
  token: string | undefined,
  language: Language,
): Promise<User | null> {
  if (!token) return null;
  const result = await pool.query<UserRow>(
    `UPDATE users SET preferred_language = $2
     WHERE id = (SELECT user_id FROM sessions WHERE token_hash = $1 AND expires_at > NOW())
     RETURNING id, email, phone_e164, display_name, preferred_language, role, must_change_password`,
    [hashToken(token), language],
  );
  return result.rows[0] ? toUser(result.rows[0]) : null;
}

export async function loginWithGoogle(profile: {
  sub: string;
  email: string;
  displayName: string;
}): Promise<{ user: User; token: string; isNewAccount: boolean }> {
  const email = profile.email.trim().toLowerCase();
  const existing = await pool.query<UserRow>(
    `SELECT id, email, phone_e164, display_name, preferred_language, role, must_change_password
     FROM users WHERE google_sub = $1 OR email = $2 ORDER BY google_sub = $1 DESC LIMIT 1`,
    [profile.sub, email],
  );
  let row = existing.rows[0];
  const isNewAccount = !row;
  if (row) {
    const linked = await pool.query<UserRow>(
      `UPDATE users SET google_sub = $2
       WHERE id = $1
       RETURNING id, email, phone_e164, display_name, preferred_language, role, must_change_password`,
      [row.id, profile.sub],
    );
    row = linked.rows[0]!;
  } else {
    const passwordHash = await hashPassword(
      randomBytes(32).toString("base64url"),
    );
    const created = await pool.query<UserRow>(
      `INSERT INTO users (id, email, password_hash, display_name, google_sub)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, phone_e164, display_name, preferred_language, role, must_change_password`,
      [
        randomUUID(),
        email,
        passwordHash,
        profile.displayName.trim() || email.split("@")[0],
        profile.sub,
      ],
    );
    row = created.rows[0]!;
  }
  return { ...(await createSession(toUser(row))), isNewAccount };
}

export async function createPasswordResetToken(email: string) {
  const user = await pool.query<{
    id: string;
    email: string;
    displayName: string;
    preferredLanguage: Language | null;
  }>(
    `SELECT id, email, display_name AS "displayName",
            preferred_language AS "preferredLanguage"
     FROM users WHERE email = $1`,
    [email.trim().toLowerCase()],
  );
  if (!user.rows[0]) return null;
  const token = randomBytes(32).toString("base64url");
  await pool.query(
    "DELETE FROM auth_tokens WHERE user_id = $1 AND purpose = 'reset_password'",
    [user.rows[0].id],
  );
  await pool.query(
    "INSERT INTO auth_tokens (token_hash, user_id, purpose, expires_at) VALUES ($1, $2, $3, NOW() + ($4 * INTERVAL '1 minute'))",
    [hashToken(token), user.rows[0].id, "reset_password", 60],
  );
  return {
    token,
    email: user.rows[0].email,
    userId: user.rows[0].id,
    displayName: user.rows[0].displayName,
    preferredLanguage: user.rows[0].preferredLanguage,
  };
}

export async function resetPasswordWithToken(
  token: string,
  password: string,
): Promise<User | null> {
  const passwordHash = await hashPassword(password);
  const result = await pool.query<UserRow>(
    `UPDATE users SET password_hash = $2, must_change_password = FALSE
     WHERE id = (SELECT user_id FROM auth_tokens WHERE token_hash = $1 AND purpose = 'reset_password' AND used_at IS NULL AND expires_at > NOW())
     RETURNING id, email, phone_e164, display_name, preferred_language, role, must_change_password`,
    [hashToken(token), passwordHash],
  );
  if (!result.rowCount) return null;
  await pool.query(
    "UPDATE auth_tokens SET used_at = NOW() WHERE token_hash = $1",
    [hashToken(token)],
  );
  return toUser(result.rows[0]!);
}

export async function savePushDevice(
  userId: string | null,
  token: string,
  platform: "android" | "ios" | "web",
) {
  await pool.query(
    `INSERT INTO push_devices (token, user_id, platform) VALUES ($1, $2, $3)
     ON CONFLICT (token) DO UPDATE
     SET user_id = EXCLUDED.user_id,
         platform = EXCLUDED.platform,
         enabled = TRUE,
         updated_at = NOW()`,
    [token, userId, platform],
  );
}

export async function setPushDeviceEnabled(token: string, enabled: boolean): Promise<boolean> {
  const result = await pool.query(
    `UPDATE push_devices SET enabled = $2, updated_at = NOW()
     WHERE token = $1`,
    [token, enabled],
  );
  return Boolean(result.rowCount);
}

export async function getPushNotificationsEnabled(userId: string): Promise<boolean> {
  const result = await pool.query<{ push_notifications_enabled: boolean }>(
    "SELECT push_notifications_enabled FROM users WHERE id = $1",
    [userId],
  );
  return result.rows[0]?.push_notifications_enabled ?? true;
}

export async function setPushNotificationsEnabled(
  userId: string,
  enabled: boolean,
): Promise<void> {
  await pool.query(
    "UPDATE users SET push_notifications_enabled = $2 WHERE id = $1",
    [userId, enabled],
  );
}

export async function logout(token: string | undefined): Promise<void> {
  if (!token) return;
  await pool.query(
    `WITH logged_out AS (
       DELETE FROM sessions
       WHERE token_hash = $1
       RETURNING user_id, last_seen_at
     )
     UPDATE users AS u
     SET last_seen_at = GREATEST(
       COALESCE(u.last_seen_at, logged_out.last_seen_at),
       logged_out.last_seen_at
     )
     FROM logged_out
     WHERE u.id = logged_out.user_id`,
    [hashToken(token)],
  );
}

export async function deleteCurrentUser(
  token: string | undefined,
): Promise<boolean> {
  if (!token) return false;
  const result = await pool.query<{ id: string }>(
    "DELETE FROM users WHERE id = (SELECT user_id FROM sessions WHERE token_hash = $1 AND expires_at > NOW()) RETURNING id",
    [hashToken(token)],
  );
  return Boolean(result.rowCount);
}
