import type {
  Quiz,
  QuizSummary,
  AnswerResult,
  AdminAuditEntry,
  AdminCatalogueSection,
  Difficulty,
  LeaderboardEntry,
  Level,
  Certificate,
} from "@/types/quiz";
import { Capacitor } from "@capacitor/core";
import { loadApiCache, saveApiCache, type SavedProgress } from "@/lib/attempt-store";
import type { Language } from "@/lib/i18n";

export interface AccountUser {
  id: string;
  email: string | null;
  phoneE164: string | null;
  displayName: string;
  preferredLanguage: Language | null;
  role: "user" | "admin";
  mustChangePassword: boolean;
}

export async function getLearnerSettings(): Promise<{ settings: LearnerSettings }> {
  return fetchJson<{ settings: LearnerSettings }>("/auth/me/learning-settings");
}

export async function saveLearnerSettings(
  settings: Pick<LearnerSettings, "weeklyGoal" | "reviewQueue">,
): Promise<{ settings: LearnerSettings }> {
  return fetchJson<{ settings: LearnerSettings }>("/auth/me/learning-settings", {
    method: "PUT",
    body: JSON.stringify(settings),
  });
}

export interface HealthStatus {
  status: string;
  service: string;
}
export interface PushInboxNotification {
  id: string;
  title: string;
  body: string;
  url: string | null;
  type: string;
  createdAt: string;
}
export interface AdminSystemMetrics {
  collectedAt: string;
  host: {
    platform: string;
    nodeVersion: string;
    uptimeSeconds: number;
    cpuCores: number;
    processCpuPercent: number;
    loadAverage1m: number | null;
    memoryTotalBytes: number;
    memoryFreeBytes: number;
    processRssBytes: number;
    processHeapUsedBytes: number;
    diskTotalBytes: number | null;
    diskFreeBytes: number | null;
  };
  database: {
    latencyMs: number;
    sizeBytes: number;
    poolTotal: number;
    poolIdle: number;
    poolWaiting: number;
  };
  api: {
    requestCount: number;
    errorCount: number;
    averageLatencyMs: number;
  };
}
export interface AdminIntegrationStatus {
  collectedAt: string;
  email: {
    provider: "smtp" | "resend";
    providers: {
      smtp: EmailProviderStatus;
      resend: EmailProviderStatus;
    };
    configured: boolean;
    verified: boolean | null;
    host: string | null;
    port: number | null;
    secure: boolean;
    tlsRejectUnauthorized: boolean;
    senderConfigured: boolean;
    replyToConfigured: boolean;
    missingVariables: string[];
    error: string | null;
    activity24Hours: { sent: number; failed: number; skipped: number };
    queue: { pending: number; processing: number; failed: number };
    lastFailure: {
      createdAt: string;
      template: string;
      errorMessage: string | null;
    } | null;
  };
  firebase: {
    configured: boolean;
    verified: boolean | null;
    projectId: string | null;
    error: string | null;
    devices: {
      total: number;
      enabled: number;
      android: number;
      ios: number;
      web: number;
    };
    queue: { pending: number; processing: number; failed: number };
    lastFailure: { createdAt: string; errorMessage: string | null } | null;
  };
}

export interface LearningSource {
  title: string;
  url: string;
}

export interface LearningLesson {
  slug: string;
  levelId: string;
  levelName: string;
  subject: string;
  title: string;
  summary: string;
  objectives: string[];
  body: string;
  estimatedMinutes: number;
  difficulty: Difficulty;
  quizSectionId: string | null;
  quizTitle: string | null;
  sources: LearningSource[];
  reviewedAt: string | null;
  builtIn: boolean;
  published: boolean;
  hasUnpublishedChanges: boolean;
}

export interface LearningProgress {
  lessonSlug: string;
  status: "started" | "completed";
  lastOpenedAt: string;
  completedAt: string | null;
}

export interface EmailProviderStatus {
  provider: "smtp" | "resend";
  configured: boolean;
  verified: boolean | null;
  from: string | null;
  host: string | null;
  port: number | null;
  secure: boolean;
  tlsRejectUnauthorized: boolean;
  senderConfigured: boolean;
  replyToConfigured: boolean;
  missingVariables: string[];
  error: string | null;
}

export interface AdminAnalytics {
  users: {
    total: number;
    newToday: number;
    newLast7Days: number;
    newLast30Days: number;
    activeNow: number;
  };
  activity: {
    totalAttempts: number;
    attemptsLast7Days: number;
    certificatesIssued: number;
    averageScore: number;
    averageTimeSeconds: number;
  };
  countries: Array<{ countryCode: string; countryName: string; attempts: number }>;
  topQuizzes: Array<{ quizId: string; quizTitle: string; attempts: number; averageScore: number }>;
}

export interface AccountProgress extends SavedProgress {
  version: number;
  deviceLabel: string | null;
}

export interface RevisionQuestion {
  quizId: string;
  quizTitle: string;
  questionId: string;
  text: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
  dueAt: string;
  intervalDays: number;
  reviewCount: number;
}

export interface LearnerSettings {
  weeklyGoal: number;
  weeklyCompleted: number;
  reviewQueue: RevisionQuestion[];
}

export interface CatalogueDraftPayload {
  title: string;
  description: string;
  difficulty: Difficulty;
  published: boolean;
}

export interface AdminUser {
  id: string;
  email: string | null;
  phoneE164: string | null;
  displayName: string;
  role: "user" | "admin";
  createdAt: string;
  leaderboardCount: number;
  certificateCount: number;
  progressCount: number;
  isOnline: boolean;
  lastSeen: string | null;
}

export interface AdminCertificate {
  code: string;
  playerName: string;
  quizTitle: string;
  levelName: string;
  percentage: number;
  issuedAt: string;
}

export interface AppUpdateSettings {
  enabled: boolean;
  minimumVersion: string;
  latestVersion: string;
  required: boolean;
  storeUrl: string | null;
  message: string;
  updatedBy: string | null;
  updatedAt: string;
}

export interface EmailPreferences {
  learningUpdates: boolean;
  reminders: boolean;
  productUpdates: boolean;
}

export type AdminEmailTemplate =
  | "adminMessage"
  | "appUpdate"
  | "newContent"
  | "maintenanceNotice"
  | "securityNotice"
  | "privacyTermsUpdate";

export type FeedbackType = "feature" | "topic" | "bug" | "general";
export type FeedbackStatus = "new" | "reviewing" | "planned" | "resolved" | "dismissed";

export interface FeedbackItem {
  id: string;
  userId: string | null;
  type: FeedbackType;
  message: string;
  contact: string | null;
  status: FeedbackStatus;
  createdAt: string;
  updatedAt: string;
}

const CONTENT_PATHS = [
  "/health",
  "/levels",
  "/learning",
  "/quizzes",
  "/submit",
  "/leaderboard",
  "/certificates",
];
const API_BASE = "https://api.quitech.online";
const NATIVE_API_FALLBACK = "https://api.quitech.online";
const SESSION_TOKEN_KEY = "quitech-session-token";

export class ApiRequestError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
  }
}

function usesNativeTokenStorage(): boolean {
  return typeof window !== "undefined" && Capacitor.isNativePlatform();
}

function sessionToken(): string | null {
  if (!usesNativeTokenStorage()) return null;
  try {
    return window.localStorage.getItem(SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

function saveSessionToken(token: string | null): void {
  if (!usesNativeTokenStorage()) return;
  try {
    if (token) window.localStorage.setItem(SESSION_TOKEN_KEY, token);
    else window.localStorage.removeItem(SESSION_TOKEN_KEY);
  } catch {
    // Browser storage may be unavailable; cookie auth still works on the web.
  }
}

function isContentPath(path: string): boolean {
  return CONTENT_PATHS.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`) || path.startsWith(`${prefix}?`),
  );
}

function apiBases(): readonly string[] {
  if (typeof window !== "undefined") {
    const nativeRuntime =
      window.location?.protocol === "capacitor:" ||
      window.location?.hostname === "localhost" ||
      window.location?.hostname === "127.0.0.1";
    if (nativeRuntime) return [NATIVE_API_FALLBACK, API_BASE];
    return ["/api"];
  }
  return [API_BASE, NATIVE_API_FALLBACK];
}

function requestUrl(base: string, path: string): string {
  return `${base}${path}`;
}

function deviceLabel(): string {
  if (typeof navigator === "undefined") return "This device";
  const userAgent = navigator.userAgent;
  if (/iPhone|iPad|Android/i.test(userAgent)) return "Mobile device";
  if (/Mac/i.test(userAgent)) return "Mac";
  if (/Windows/i.test(userAgent)) return "Windows PC";
  return "This device";
}

async function fetchJson<T>(path: string, options?: RequestInit): Promise<T> {
  const timeoutController = new AbortController();
  const timeout = globalThis.setTimeout(() => timeoutController.abort(), 12000);
  const token = sessionToken();
  const hasBody = options?.body !== undefined && options.body !== null;
  const requestInit: RequestInit = {
    headers: new Headers({
      ...(hasBody ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    credentials: "include",
    signal: timeoutController.signal,
    ...options,
  };
  let response: Response | null = null;
  const cacheable = (!options?.method || options.method === "GET") && isContentPath(path);
  let lastError: unknown;

  for (const base of apiBases()) {
    try {
      response = await fetch(requestUrl(base, path), requestInit);
      if (response.ok) break;
      let message = `Request failed with status ${response.status}`;
      try {
        const body = (await response.clone().json()) as { error?: string };
        if (body.error) message = body.error;
      } catch {
        // Use the status-based fallback message.
      }
      lastError = new ApiRequestError(response.status, message);
    } catch (error) {
      lastError = error;
    }
  }

  globalThis.clearTimeout(timeout);

  if (!response || !response.ok) {
    const cached = cacheable ? loadApiCache<T>(path) : null;
    if (cached !== null) return cached;
    if (response) {
      const error = (await response.json().catch(() => ({ error: "Request failed" }))) as {
        error?: string;
      };
      throw new ApiRequestError(
        response.status,
        error.error || `Request failed with status ${response.status}`,
      );
    }
    throw lastError;
  }

  let data: T;
  try {
    data = (await response.json()) as T;
  } catch (error) {
    const cached = cacheable ? loadApiCache<T>(path) : null;
    if (cached !== null) return cached;
    throw error;
  }
  if (cacheable) saveApiCache(path, data);
  return data;
}

export async function getLevels(): Promise<{ levels: Level[]; totalQuestions: number }> {
  return fetchJson<{ levels: Level[]; totalQuestions: number }>("/levels");
}

export async function getQuizzes(levelId?: string): Promise<{ quizzes: QuizSummary[] }> {
  return fetchJson<{ quizzes: QuizSummary[] }>(
    `/quizzes${levelId ? `?level=${encodeURIComponent(levelId)}` : ""}`,
  );
}

export async function getQuiz(id: string, limit?: number, seed?: string): Promise<{ quiz: Quiz }> {
  const params = new URLSearchParams();
  if (limit) params.set("limit", String(limit));
  if (seed) params.set("seed", seed);
  const query = params.toString();
  return fetchJson<{ quiz: Quiz }>(`/quizzes/${encodeURIComponent(id)}${query ? `?${query}` : ""}`);
}

export async function submitAnswers(payload: {
  quizId: string;
  playerName: string;
  visitorId?: string | null;
  countryCode?: string | null;
  countryName?: string | null;
  showOnLeaderboard?: boolean;
  questionIds?: string[];
  answers: Record<string, number>;
  timeSpentSeconds: number;
  challengeId?: string;
}): Promise<{ result: AnswerResult }> {
  return fetchJson<{ result: AnswerResult }>("/submit", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getLeaderboard(filters?: {
  quizId?: string;
  levelId?: string;
  countryCode?: string;
  challengeId?: string;
}): Promise<{
  leaderboard: LeaderboardEntry[];
}> {
  const params = new URLSearchParams();
  if (filters?.quizId) params.set("quizId", filters.quizId);
  if (filters?.levelId) params.set("levelId", filters.levelId);
  if (filters?.countryCode) params.set("countryCode", filters.countryCode);
  if (filters?.challengeId) params.set("challengeId", filters.challengeId);
  const query = params.toString();
  return fetchJson<{ leaderboard: LeaderboardEntry[] }>(`/leaderboard${query ? `?${query}` : ""}`);
}

export async function getCertificate(code: string): Promise<{ certificate: Certificate }> {
  return fetchJson<{ certificate: Certificate }>(`/certificates/${encodeURIComponent(code)}`);
}

export async function getHealth(): Promise<HealthStatus> {
  return fetchJson<HealthStatus>("/health");
}
export async function getAdminSystemMetrics(): Promise<AdminSystemMetrics> {
  return fetchJson<AdminSystemMetrics>("/admin/system");
}
export async function getAdminIntegrationStatus(): Promise<AdminIntegrationStatus> {
  return fetchJson<AdminIntegrationStatus>("/admin/integrations");
}
export async function saveAdminEmailProvider(
  provider: "smtp" | "resend",
): Promise<{ provider: "smtp" | "resend" }> {
  return fetchJson<{ provider: "smtp" | "resend" }>("/admin/integrations/email-provider", {
    method: "PUT",
    body: JSON.stringify({ provider }),
  });
}
export async function getAdminAnalytics(filters?: {
  from?: string;
  to?: string;
}): Promise<AdminAnalytics> {
  const params = new URLSearchParams();
  if (filters?.from) params.set("from", filters.from);
  if (filters?.to) params.set("to", filters.to);
  const query = params.toString();
  return fetchJson<AdminAnalytics>(`/admin/analytics${query ? `?${query}` : ""}`);
}

export async function getAppUpdateSettings(): Promise<{ settings: AppUpdateSettings }> {
  return fetchJson<{ settings: AppUpdateSettings }>("/app-update");
}

export async function createFeedback(payload: {
  type: FeedbackType;
  message: string;
  contact?: string;
}): Promise<{ feedback: FeedbackItem }> {
  return fetchJson<{ feedback: FeedbackItem }>("/feedback", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getAdminFeedback(
  status?: FeedbackStatus,
): Promise<{ feedback: FeedbackItem[] }> {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return fetchJson<{ feedback: FeedbackItem[] }>(`/admin/feedback${query}`);
}

export async function updateFeedbackStatus(
  id: string,
  status: FeedbackStatus,
): Promise<{ feedback: FeedbackItem }> {
  return fetchJson<{ feedback: FeedbackItem }>(`/admin/feedback/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function saveAppUpdateSettings(
  settings: Omit<AppUpdateSettings, "updatedBy" | "updatedAt">,
): Promise<{ settings: AppUpdateSettings }> {
  return fetchJson<{ settings: AppUpdateSettings }>("/app-update", {
    method: "PUT",
    body: JSON.stringify(settings),
  });
}

export async function getCurrentUser(): Promise<{ user: AccountUser | null }> {
  return fetchJson<{ user: AccountUser | null }>("/auth/me");
}

export async function saveLanguagePreference(
  language: Exclude<AccountUser["preferredLanguage"], null>,
): Promise<{ user: AccountUser }> {
  return fetchJson<{ user: AccountUser }>("/auth/me/language", {
    method: "PUT",
    body: JSON.stringify({ language }),
  });
}

export async function updatePresence(): Promise<void> {
  await fetchJson<{ ok: true }>("/auth/me/presence", { method: "POST" });
}

export async function updateCurrentUser(displayName: string): Promise<{ user: AccountUser }> {
  return fetchJson<{ user: AccountUser }>("/auth/me", {
    method: "PATCH",
    body: JSON.stringify({ displayName }),
  });
}

export async function changeCurrentPassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await fetchJson<{ ok: true }>("/auth/me/password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function getMyActivity(): Promise<{
  history: LeaderboardEntry[];
  certificates: Certificate[];
}> {
  return fetchJson<{ history: LeaderboardEntry[]; certificates: Certificate[] }>(
    "/auth/me/activity",
  );
}

export async function setLeaderboardVisibility(
  quizId: string,
  visible: boolean,
  visitorId?: string | null,
): Promise<{ visible: boolean }> {
  return fetchJson<{ visible: boolean }>(`/auth/me/leaderboard/${encodeURIComponent(quizId)}`, {
    method: "PATCH",
    body: JSON.stringify({ visible, visitorId }),
  });
}

export async function getAccountProgress(
  quizId: string,
  challengeId?: string,
): Promise<{ progress: AccountProgress | null }> {
  const params = new URLSearchParams();
  if (challengeId) params.set("challengeId", challengeId);
  const query = params.toString();
  return fetchJson<{ progress: AccountProgress | null }>(
    `/auth/me/progress/${encodeURIComponent(quizId)}${query ? `?${query}` : ""}`,
  );
}

export async function getAccountProgressList(): Promise<{ progress: AccountProgress[] }> {
  return fetchJson<{ progress: AccountProgress[] }>("/auth/me/progress");
}

export async function saveAccountProgress(
  progress: SavedProgress,
): Promise<{ progress: AccountProgress }> {
  return fetchJson<{ progress: AccountProgress }>(
    `/auth/me/progress/${encodeURIComponent(progress.quizId)}`,
    {
      method: "PUT",
      body: JSON.stringify({ ...progress, deviceLabel: deviceLabel() }),
    },
  );
}

export async function deleteAccountProgress(quizId: string, challengeId?: string): Promise<void> {
  const params = new URLSearchParams();
  if (challengeId) params.set("challengeId", challengeId);
  const query = params.toString();
  await fetchJson<{ ok: true }>(
    `/auth/me/progress/${encodeURIComponent(quizId)}${query ? `?${query}` : ""}`,
    { method: "DELETE" },
  );
}

export async function registerAccount(payload: {
  email?: string;
  phoneE164?: string;
  password: string;
  displayName: string;
}): Promise<{ user: AccountUser; token?: string }> {
  const result = await fetchJson<{ user: AccountUser; token?: string }>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  saveSessionToken(result.token ?? null);
  return result;
}

export async function loginAccount(payload: {
  identifier: string;
  password: string;
}): Promise<{ user: AccountUser; token?: string }> {
  const result = await fetchJson<{ user: AccountUser; token?: string }>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  saveSessionToken(result.token ?? null);
  return result;
}

export async function loginWithGoogle(
  credential: string,
): Promise<{ user: AccountUser; token?: string }> {
  const result = await fetchJson<{ user: AccountUser; token?: string }>("/auth/google", {
    method: "POST",
    body: JSON.stringify({ credential }),
  });
  saveSessionToken(result.token ?? null);
  return result;
}

export async function requestPasswordReset(email: string): Promise<{ ok: true; message: string }> {
  return fetchJson<{ ok: true; message: string }>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(token: string, password: string): Promise<void> {
  await fetchJson<{ ok: true }>("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ token, password }),
  });
}

export async function registerPushDevice(
  token: string,
  platform: "android" | "ios" | "web",
): Promise<void> {
  await fetchJson<{ ok: true }>("/push/device", {
    method: "PUT",
    body: JSON.stringify({ token, platform }),
  });
}

export async function savePushDevicePreference(
  token: string,
  enabled: boolean,
): Promise<{ enabled: boolean }> {
  return fetchJson<{ enabled: boolean }>("/push/device", {
    method: "PATCH",
    body: JSON.stringify({ token, enabled }),
  });
}

export async function getPushNotificationPreference(): Promise<{
  enabled: boolean;
}> {
  return fetchJson<{ enabled: boolean }>("/auth/me/push-device");
}

export async function getPendingPushNotifications(
  token: string,
): Promise<{ notifications: PushInboxNotification[] }> {
  return fetchJson<{ notifications: PushInboxNotification[] }>("/auth/me/push-inbox", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
}

export async function acknowledgePushNotifications(token: string, ids: string[]): Promise<void> {
  await fetchJson<{ ok: true }>("/auth/me/push-inbox/ack", {
    method: "POST",
    body: JSON.stringify({ token, ids }),
  });
}

export async function savePushNotificationPreference(
  enabled: boolean,
): Promise<{ enabled: boolean }> {
  return fetchJson<{ enabled: boolean }>("/auth/me/push-device", {
    method: "PATCH",
    body: JSON.stringify({ enabled }),
  });
}

export async function sendAdminPushNotification(payload: {
  title: string;
  body: string;
  url?: string;
}): Promise<{ recipients: number; sent: number; failed: number }> {
  return fetchJson<{ recipients: number; sent: number; failed: number }>("/admin/notifications", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getEmailPreferences(): Promise<{
  preferences: EmailPreferences;
}> {
  return fetchJson<{ preferences: EmailPreferences }>("/auth/me/email-preferences");
}

export async function saveEmailPreferences(
  preferences: EmailPreferences,
): Promise<{ preferences: EmailPreferences }> {
  return fetchJson<{ preferences: EmailPreferences }>("/auth/me/email-preferences", {
    method: "PUT",
    body: JSON.stringify(preferences),
  });
}

export async function getPublicEmailPreferences(
  token: string,
): Promise<{ preferences: EmailPreferences }> {
  return fetchJson<{ preferences: EmailPreferences }>(
    `/email-preferences?token=${encodeURIComponent(token)}`,
  );
}

export async function savePublicEmailPreferences(
  token: string,
  preferences: EmailPreferences,
): Promise<{ preferences: EmailPreferences }> {
  return fetchJson<{ preferences: EmailPreferences }>("/email-preferences", {
    method: "PUT",
    body: JSON.stringify({ token, ...preferences }),
  });
}

export async function sendAdminEmail(payload: {
  template: AdminEmailTemplate;
  subject: string;
  title: string;
  message: string;
  actionLabel?: string;
  actionUrl?: string;
}): Promise<{ queued: number; campaignId: string }> {
  return fetchJson<{ queued: number; campaignId: string }>("/admin/emails", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function sendAdminTestEmail(): Promise<{
  sentTo: string;
  messageId: string | null;
}> {
  return fetchJson<{ sentTo: string; messageId: string | null }>("/admin/emails/test", {
    method: "POST",
  });
}

export async function logoutAccount(): Promise<void> {
  await fetchJson<{ ok: true }>("/auth/logout", { method: "POST" });
  saveSessionToken(null);
}

export async function deleteCurrentAccount(): Promise<void> {
  await fetchJson<{ ok: true }>("/auth/me", { method: "DELETE" });
  saveSessionToken(null);
}

export async function deleteLeaderboardEntry(id: string): Promise<void> {
  await fetchJson<{ ok: true }>(`/admin/leaderboard/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function getAdminCatalogue(): Promise<{ sections: AdminCatalogueSection[] }> {
  return fetchJson<{ sections: AdminCatalogueSection[] }>("/admin/catalogue");
}

export async function getAdminAuditLog(): Promise<{ auditLog: AdminAuditEntry[] }> {
  return fetchJson<{ auditLog: AdminAuditEntry[] }>("/admin/audit-log");
}

export async function getAdminUsers(
  search?: string,
  offset = 0,
): Promise<{ users: AdminUser[]; total: number }> {
  const params = new URLSearchParams();
  if (search?.trim()) params.set("search", search.trim());
  params.set("limit", "50");
  params.set("offset", String(offset));
  return fetchJson<{ users: AdminUser[]; total: number }>(`/admin/users?${params.toString()}`);
}

export async function deleteAdminUser(userId: string): Promise<void> {
  await fetchJson<{ ok: true }>(`/admin/users/${encodeURIComponent(userId)}`, {
    method: "DELETE",
  });
}

export async function updateAdminUser(userId: string, displayName: string): Promise<void> {
  await fetchJson<{ ok: true }>(`/admin/users/${encodeURIComponent(userId)}`, {
    method: "PATCH",
    body: JSON.stringify({ displayName }),
  });
}

export async function resetAdminUserPassword(
  userId: string,
): Promise<{ temporaryPassword: string }> {
  return fetchJson<{ temporaryPassword: string }>(
    `/admin/users/${encodeURIComponent(userId)}/reset-password`,
    {
      method: "POST",
    },
  );
}

export async function updateAdminUserRole(userId: string, role: "user" | "admin"): Promise<void> {
  await fetchJson<{ ok: true }>(`/admin/users/${encodeURIComponent(userId)}/role`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });
}

export async function getAdminCertificates(): Promise<{ certificates: AdminCertificate[] }> {
  return fetchJson<{ certificates: AdminCertificate[] }>("/admin/certificates");
}

export async function deleteAdminCertificate(code: string): Promise<void> {
  await fetchJson<{ ok: true }>(`/admin/certificates/${encodeURIComponent(code)}`, {
    method: "DELETE",
  });
}

export async function saveCatalogueDraft(
  sectionId: string,
  draft: CatalogueDraftPayload,
): Promise<{ section: AdminCatalogueSection }> {
  return fetchJson<{ section: AdminCatalogueSection }>(
    `/admin/catalogue/${encodeURIComponent(sectionId)}`,
    {
      method: "PUT",
      body: JSON.stringify(draft),
    },
  );
}

export async function publishCatalogueSection(
  sectionId: string,
): Promise<{ section: AdminCatalogueSection }> {
  return fetchJson<{ section: AdminCatalogueSection }>(
    `/admin/catalogue/${encodeURIComponent(sectionId)}/publish`,
    { method: "POST" },
  );
}

export async function getLearningLessons(): Promise<{ lessons: LearningLesson[] }> {
  return fetchJson<{ lessons: LearningLesson[] }>("/learning");
}

export async function getLearningLesson(slug: string): Promise<{ lesson: LearningLesson }> {
  return fetchJson<{ lesson: LearningLesson }>(`/learning/${encodeURIComponent(slug)}`);
}

export async function getLearningProgress(): Promise<{
  progress: LearningProgress[];
}> {
  return fetchJson<{ progress: LearningProgress[] }>("/auth/me/learning-progress");
}

export async function saveLearningProgress(
  slug: string,
  status: LearningProgress["status"],
): Promise<{ progress: LearningProgress }> {
  return fetchJson<{ progress: LearningProgress }>(
    `/auth/me/learning-progress/${encodeURIComponent(slug)}`,
    { method: "PUT", body: JSON.stringify({ status }) },
  );
}

export type LearningLessonDraft = Pick<
  LearningLesson,
  | "levelId"
  | "subject"
  | "title"
  | "summary"
  | "objectives"
  | "body"
  | "estimatedMinutes"
  | "difficulty"
  | "quizSectionId"
  | "sources"
  | "reviewedAt"
>;

export async function getAdminLearningLessons(): Promise<{
  lessons: LearningLesson[];
}> {
  return fetchJson<{ lessons: LearningLesson[] }>("/admin/learning");
}

export async function saveAdminLearningLesson(
  slug: string,
  draft: LearningLessonDraft,
): Promise<{ lesson: LearningLesson }> {
  return fetchJson<{ lesson: LearningLesson }>(`/admin/learning/${encodeURIComponent(slug)}`, {
    method: "PUT",
    body: JSON.stringify(draft),
  });
}

export async function publishAdminLearningLesson(
  slug: string,
): Promise<{ lesson: LearningLesson }> {
  return fetchJson<{ lesson: LearningLesson }>(
    `/admin/learning/${encodeURIComponent(slug)}/publish`,
    { method: "POST" },
  );
}
