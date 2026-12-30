import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Database,
  Download,
  Eye,
  EyeOff,
  FileQuestion,
  Gauge,
  History,
  Layers3,
  Loader2,
  LockKeyhole,
  LogIn,
  Mail,
  MailCheck,
  PencilLine,
  Server,
  RefreshCw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Trophy,
  Trash2,
  UserRoundCheck,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import {
  deleteLeaderboardEntry,
  deleteAdminUser,
  deleteAdminCertificate,
  getAdminFeedback,
  getAdminAuditLog,
  getAdminCatalogue,
  getCurrentUser,
  getHealth,
  getAdminUsers,
  getAdminCertificates,
  getAdminSystemMetrics,
  getAdminIntegrationStatus,
  getAdminAnalytics,
  getLeaderboard,
  getLevels,
  getAppUpdateSettings,
  publishCatalogueSection,
  saveAppUpdateSettings,
  saveCatalogueDraft,
  sendAdminPushNotification,
  sendAdminEmail,
  sendAdminTestEmail,
  saveAdminEmailProvider,
  updateFeedbackStatus,
  updateAdminUser,
  resetAdminUserPassword,
  updateAdminUserRole,
  type FeedbackStatus,
  type AdminSystemMetrics,
  type AdminIntegrationStatus,
  type AdminEmailTemplate,
} from "@/lib/api";
import { cn } from "@/lib/utils";
import { notifications } from "@/lib/notifications";
import { useTranslation } from "react-i18next";
import i18n from "@/lib/i18n";
import type {
  AdminAuditEntry,
  AdminCatalogueSection,
  Difficulty,
  LeaderboardEntry,
  Level,
  QuizSummary,
} from "@/types/quiz";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: ({ context }) => {
    if (context.user.role !== "admin") {
      throw redirect({ to: "/" });
    }
  },
  head: () => ({
    meta: [
      { title: i18n.t("adminPageTitle") },
      {
        name: "description",
        content: i18n.t("adminPageDescription"),
      },
      { property: "og:title", content: i18n.t("adminPageTitle") },
      {
        property: "og:description",
        content: i18n.t("adminPageDescription"),
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminPage,
});

type StatusTone = "ready" | "warning" | "blocked";

const pushMessageTemplates = [
  {
    id: "hello",
    label: "A friendly hello",
    title: "A little hello from Quitech",
    body: "We’re glad you’re learning with us. Whenever you’re ready, there’s always something new to explore on Quitech.",
    url: "/",
  },
  {
    id: "new-lessons",
    label: "New learning content",
    title: "New lessons are ready",
    body: "We’ve added fresh lessons to help you keep learning at your own pace. Take a look whenever you have a moment.",
    url: "/learn",
  },
  {
    id: "study-greeting",
    label: "Gentle study encouragement",
    title: "Keep your learning going",
    body: "A few minutes of focused study can make a difference. Pick up where you left off whenever it suits you.",
    url: "/learn",
  },
  {
    id: "daily-challenge",
    label: "Daily challenge",
    title: "Your next challenge is waiting",
    body: "Ready for a quick brain stretch? Try today’s challenge whenever you have a few minutes.",
    url: "/daily-challenge",
  },
  {
    id: "app-update",
    label: "App update",
    title: "Quitech has an update",
    body: "We’ve made improvements to your Quitech experience. Open the app to see what’s new and keep learning.",
    url: "/",
  },
  {
    id: "service-notice",
    label: "Service or maintenance notice",
    title: "A quick Quitech update",
    body: "We’re making improvements to Quitech. Some features may be briefly unavailable; thank you for your patience.",
    url: "/",
  },
] as const;

interface ReadinessItem {
  label: string;
  detail: string;
  tone: StatusTone;
}

interface CatalogueDraftForm {
  title: string;
  description: string;
  difficulty: Difficulty;
  published: boolean;
}

type SortDirection = "asc" | "desc";

function sortAdminRows<T>(
  rows: readonly T[],
  getValue: (row: T) => string | number,
  direction: SortDirection,
): T[] {
  return [...rows].sort((left, right) => {
    const leftValue = getValue(left);
    const rightValue = getValue(right);
    const comparison =
      typeof leftValue === "number" && typeof rightValue === "number"
        ? leftValue - rightValue
        : String(leftValue).localeCompare(String(rightValue), undefined, {
            numeric: true,
            sensitivity: "base",
          });
    return direction === "asc" ? comparison : -comparison;
  });
}

const adminAreas = [
  ["Overview", "#admin-overview"],
  ["Integrations", "#admin-integrations"],
  ["Catalogue", "#admin-catalogue"],
  ["Users", "#admin-users"],
  ["Certificates", "#admin-certificates"],
  ["Rankings", "#admin-rankings"],
  ["Feedback", "#admin-feedback"],
  ["Messaging", "#admin-messaging"],
  ["Operations", "#admin-operations"],
  ["Audit", "#admin-audit"],
] as const;

const difficultyOrder: Difficulty[] = ["Easy", "Medium", "Hard"];

function formatNumber(value: number): string {
  return value.toLocaleString();
}

function downloadJson(filename: string, value: unknown): void {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }),
  );
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}
function formatBytes(value: number): string {
  if (value < 1024) return `${value} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let amount = value;
  let unitIndex = -1;
  while (amount >= 1024 && unitIndex < units.length - 1) {
    amount /= 1024;
    unitIndex += 1;
  }
  return `${amount.toFixed(amount >= 10 ? 0 : 1)} ${units[unitIndex]}`;
}

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days) return `${days}d ${hours}h`;
  if (hours) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function percent(value: number, total: number): number {
  return total === 0 ? 0 : Math.round((value / total) * 100);
}

function statusClass(tone: StatusTone): string {
  if (tone === "ready")
    return "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
  if (tone === "warning")
    return "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300";
  return "border-destructive/25 bg-destructive/10 text-destructive";
}

function flattenSections(levels: Level[]): QuizSummary[] {
  return levels.flatMap((level) => level.sections);
}

function draftFromSection(section: AdminCatalogueSection): CatalogueDraftForm {
  return {
    title: section.draftTitle,
    description: section.draftDescription,
    difficulty: section.draftDifficulty,
    published: section.draftPublished,
  };
}

function isEditableSection(section: QuizSummary): section is AdminCatalogueSection {
  return "draftTitle" in section;
}

function auditActionLabel(action: string): string {
  if (action === "catalogue.draft_saved") return "Draft saved";
  if (action === "catalogue.published") return "Published";
  return action;
}

function auditDetail(entry: AdminAuditEntry): string {
  const title =
    typeof entry.metadata["title"] === "string" ? entry.metadata["title"] : entry.entityId;
  const difficulty =
    typeof entry.metadata["difficulty"] === "string" ? entry.metadata["difficulty"] : null;
  const visible = typeof entry.metadata["visible"] === "boolean" ? entry.metadata["visible"] : null;
  return [title, difficulty, visible === null ? null : visible ? "Visible" : "Hidden"]
    .filter(Boolean)
    .join(" / ");
}

function AdminPage() {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("all");
  const [confirmingLeaderboardId, setConfirmingLeaderboardId] = useState<string | null>(null);
  const [confirmingUserId, setConfirmingUserId] = useState<string | null>(null);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editingUserName, setEditingUserName] = useState("");
  const [temporaryPassword, setTemporaryPassword] = useState<{
    userId: string;
    value: string;
  } | null>(null);
  const [userQuery, setUserQuery] = useState("");
  const [userOffset, setUserOffset] = useState(0);
  const [confirmingCertificateCode, setConfirmingCertificateCode] = useState<string | null>(null);
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [catalogueDraft, setCatalogueDraft] = useState<CatalogueDraftForm | null>(null);
  const [catalogueAction, setCatalogueAction] = useState<{
    tone: StatusTone;
    message: string;
  } | null>(null);
  const [appUpdateDraft, setAppUpdateDraft] = useState<{
    enabled: boolean;
    minimumVersion: string;
    latestVersion: string;
    required: boolean;
    storeUrl: string;
    message: string;
  } | null>(null);
  const [appUpdateAction, setAppUpdateAction] = useState<{
    tone: StatusTone;
    message: string;
  } | null>(null);
  const [leaderboardAction, setLeaderboardAction] = useState<{
    tone: StatusTone;
    message: string;
  } | null>(null);
  const [feedbackFilter, setFeedbackFilter] = useState<FeedbackStatus | "all">("all");
  const [catalogueSort, setCatalogueSort] = useState("title");
  const [catalogueLimit, setCatalogueLimit] = useState("12");
  const [userSort, setUserSort] = useState("newest");
  const [certificateSort, setCertificateSort] = useState("newest");
  const [leaderboardSort, setLeaderboardSort] = useState("score");
  const [feedbackSort, setFeedbackSort] = useState("newest");
  const [analyticsFrom, setAnalyticsFrom] = useState("");
  const [analyticsTo, setAnalyticsTo] = useState("");
  const [pushTemplate, setPushTemplate] = useState("");
  const [pushDraft, setPushDraft] = useState({ title: "", body: "", url: "/" });
  const [pushAction, setPushAction] = useState<{ tone: StatusTone; message: string } | null>(null);
  const [emailDraft, setEmailDraft] = useState<{
    template: AdminEmailTemplate;
    subject: string;
    title: string;
    message: string;
    actionLabel: string;
    actionUrl: string;
  }>({
    template: "adminMessage",
    subject: "",
    title: "",
    message: "",
    actionLabel: "",
    actionUrl: "",
  });
  const [emailAction, setEmailAction] = useState<{
    tone: StatusTone;
    message: string;
  } | null>(null);
  const [emailProviderDraft, setEmailProviderDraft] = useState<"smtp" | "resend">("smtp");

  useEffect(() => {
    for (const action of [
      catalogueAction,
      appUpdateAction,
      leaderboardAction,
      pushAction,
      emailAction,
    ]) {
      if (!action) continue;
      const type =
        action.tone === "blocked" ? "error" : action.tone === "warning" ? "warning" : "success";
      notifications[type](action.message);
    }
  }, [appUpdateAction, catalogueAction, emailAction, leaderboardAction, pushAction]);

  const accountQuery = useQuery({ queryKey: ["auth", "me"], queryFn: () => getCurrentUser() });
  const account = accountQuery.data?.user ?? null;
  const isAdmin = account?.role === "admin";

  const levelsQuery = useQuery({
    queryKey: ["admin", "levels"],
    queryFn: () => getLevels(),
    enabled: isAdmin,
  });
  const catalogueQuery = useQuery({
    queryKey: ["admin", "catalogue"],
    queryFn: () => getAdminCatalogue(),
    enabled: isAdmin,
  });
  const auditQuery = useQuery({
    queryKey: ["admin", "audit-log"],
    queryFn: () => getAdminAuditLog(),
    enabled: isAdmin,
  });
  const leaderboardQuery = useQuery({
    queryKey: ["admin", "leaderboard"],
    queryFn: () => getLeaderboard(),
    enabled: isAdmin,
  });
  const usersQuery = useQuery({
    queryKey: ["admin", "users", userQuery, userOffset],
    queryFn: () => getAdminUsers(userQuery, userOffset),
    enabled: isAdmin,
    refetchInterval: 15_000,
  });
  const certificatesQuery = useQuery({
    queryKey: ["admin", "certificates"],
    queryFn: () => getAdminCertificates(),
    enabled: isAdmin,
  });
  const healthQuery = useQuery({
    queryKey: ["admin", "health"],
    queryFn: () => getHealth(),
    enabled: isAdmin,
  });
  const systemMetricsQuery = useQuery({
    queryKey: ["admin", "system-metrics"],
    queryFn: () => getAdminSystemMetrics(),
    enabled: isAdmin,
    refetchInterval: 30_000,
  });
  const integrationStatusQuery = useQuery({
    queryKey: ["admin", "integrations"],
    queryFn: () => getAdminIntegrationStatus(),
    enabled: isAdmin,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
  });
  const analyticsQuery = useQuery({
    queryKey: ["admin", "analytics", analyticsFrom, analyticsTo],
    queryFn: () =>
      getAdminAnalytics({
        ...(analyticsFrom ? { from: analyticsFrom } : {}),
        ...(analyticsTo ? { to: analyticsTo } : {}),
      }),
    enabled: isAdmin,
    refetchInterval: 15_000,
  });
  const appUpdateQuery = useQuery({
    queryKey: ["admin", "app-update"],
    queryFn: () => getAppUpdateSettings(),
    enabled: isAdmin,
  });
  const feedbackQuery = useQuery({
    queryKey: ["admin", "feedback", feedbackFilter],
    queryFn: () => getAdminFeedback(feedbackFilter === "all" ? undefined : feedbackFilter),
    enabled: isAdmin,
  });
  const deleteLeaderboardMutation = useMutation({
    mutationFn: deleteLeaderboardEntry,
    onSuccess: () => {
      setConfirmingLeaderboardId(null);
      setLeaderboardAction({ tone: "ready", message: "The ranking entry has been removed." });
      void leaderboardQuery.refetch();
    },
    onError: (error) => {
      setLeaderboardAction({
        tone: "blocked",
        message: error instanceof Error ? error.message : "We couldn’t remove that ranking entry.",
      });
    },
  });
  const deleteAdminUserMutation = useMutation({
    mutationFn: deleteAdminUser,
    onSuccess: () => {
      setConfirmingUserId(null);
      void usersQuery.refetch();
      void certificatesQuery.refetch();
      setLeaderboardAction({
        tone: "ready",
        message: "The user and linked account data have been removed.",
      });
    },
    onError: (error) => {
      setLeaderboardAction({
        tone: "blocked",
        message: error instanceof Error ? error.message : "We couldn’t remove that user’s data.",
      });
    },
  });
  const updateAdminUserMutation = useMutation({
    mutationFn: ({ userId, displayName }: { userId: string; displayName: string }) =>
      updateAdminUser(userId, displayName),
    onSuccess: () => {
      setEditingUserId(null);
      setEditingUserName("");
      void usersQuery.refetch();
      setLeaderboardAction({ tone: "ready", message: "The user’s name has been updated." });
    },
    onError: (error) =>
      setLeaderboardAction({
        tone: "blocked",
        message: error instanceof Error ? error.message : "We couldn’t update that user.",
      }),
  });
  const resetAdminPasswordMutation = useMutation({
    mutationFn: resetAdminUserPassword,
    onSuccess: (result, userId) => {
      setTemporaryPassword({ userId, value: result.temporaryPassword });
      setLeaderboardAction({
        tone: "ready",
        message: "A temporary password is ready. Copy it now; you won’t be able to see it again.",
      });
    },
    onError: (error) =>
      setLeaderboardAction({
        tone: "blocked",
        message:
          error instanceof Error ? error.message : "We couldn’t create a temporary password.",
      }),
  });
  const updateAdminRoleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: "user" | "admin" }) =>
      updateAdminUserRole(userId, role),
    onSuccess: () => {
      void usersQuery.refetch();
      setLeaderboardAction({ tone: "ready", message: "Admin access has been updated." });
    },
    onError: (error) =>
      setLeaderboardAction({
        tone: "blocked",
        message: error instanceof Error ? error.message : "We couldn’t update admin access.",
      }),
  });
  const deleteAdminCertificateMutation = useMutation({
    mutationFn: deleteAdminCertificate,
    onSuccess: () => {
      setConfirmingCertificateCode(null);
      void certificatesQuery.refetch();
      setLeaderboardAction({ tone: "ready", message: "The certificate has been revoked." });
    },
    onError: (error) => {
      setLeaderboardAction({
        tone: "blocked",
        message: error instanceof Error ? error.message : "We couldn’t revoke that certificate.",
      });
    },
  });
  const saveCatalogueMutation = useMutation({
    mutationFn: ({ sectionId, draft }: { sectionId: string; draft: CatalogueDraftForm }) =>
      saveCatalogueDraft(sectionId, draft),
    onSuccess: ({ section }) => {
      setCatalogueDraft(draftFromSection(section));
      setCatalogueAction({ tone: "ready", message: "Your draft is saved." });
      void catalogueQuery.refetch();
      void levelsQuery.refetch();
    },
    onError: (error) => {
      setCatalogueAction({
        tone: "blocked",
        message: error instanceof Error ? error.message : "We couldn’t save your draft.",
      });
    },
  });
  const saveAppUpdateMutation = useMutation({
    mutationFn: saveAppUpdateSettings,
    onSuccess: ({ settings }) => {
      setAppUpdateDraft({
        enabled: settings.enabled,
        minimumVersion: settings.minimumVersion,
        latestVersion: settings.latestVersion,
        required: settings.required,
        storeUrl: settings.storeUrl ?? "",
        message: settings.message,
      });
      setAppUpdateAction({
        tone: "ready",
        message: t("adminAppUpdateReminderSaved"),
      });
      void appUpdateQuery.refetch();
    },
    onError: (error) => {
      setAppUpdateAction({
        tone: "blocked",
        message:
          error instanceof Error ? error.message : "We couldn’t save the app update settings.",
      });
    },
  });
  const publishCatalogueMutation = useMutation({
    mutationFn: async ({ sectionId, draft }: { sectionId: string; draft: CatalogueDraftForm }) => {
      await saveCatalogueDraft(sectionId, draft);
      return publishCatalogueSection(sectionId);
    },
    onSuccess: ({ section }) => {
      setCatalogueDraft(draftFromSection(section));
      setCatalogueAction({ tone: "ready", message: "Your section is now live." });
      void catalogueQuery.refetch();
      void levelsQuery.refetch();
    },
    onError: (error) => {
      setCatalogueAction({
        tone: "blocked",
        message: error instanceof Error ? error.message : "We couldn’t publish that section.",
      });
    },
  });
  const feedbackStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: FeedbackStatus }) =>
      updateFeedbackStatus(id, status),
    onSuccess: () => {
      void feedbackQuery.refetch();
      setLeaderboardAction({ tone: "ready", message: "The feedback status has been updated." });
    },
    onError: (error) =>
      setLeaderboardAction({
        tone: "blocked",
        message: error instanceof Error ? error.message : "We couldn’t update the feedback status.",
      }),
  });
  const sendPushMutation = useMutation({
    mutationFn: sendAdminPushNotification,
    onSuccess: (result) => {
      setPushTemplate("");
      setPushDraft({ title: "", body: "", url: "/" });
      setPushAction({
        tone: result.failed ? "warning" : "ready",
        message: `We sent it to ${formatNumber(result.sent)} of ${formatNumber(result.recipients)} opted-in devices.`,
      });
    },
    onError: (error) => {
      setPushAction({
        tone: "blocked",
        message: error instanceof Error ? error.message : "We couldn’t send that notification.",
      });
    },
  });
  const sendEmailMutation = useMutation({
    mutationFn: sendAdminEmail,
    onSuccess: (result) => {
      setEmailDraft((current) => ({
        ...current,
        subject: "",
        title: "",
        message: "",
        actionLabel: "",
        actionUrl: "",
      }));
      setEmailAction({
        tone: "ready",
        message: `${formatNumber(result.queued)} personalized emails are ready to be sent.`,
      });
    },
    onError: (error) => {
      setEmailAction({
        tone: "blocked",
        message:
          error instanceof Error ? error.message : "We couldn’t prepare that email for sending.",
      });
    },
  });
  const sendEmailTestMutation = useMutation({
    mutationFn: sendAdminTestEmail,
    onSuccess: (result) => {
      setEmailAction({
        tone: "ready",
        message: `Your test email is on its way to ${result.sentTo}. Check your inbox and spam folder.`,
      });
    },
    onError: (error) => {
      setEmailAction({
        tone: "blocked",
        message: error instanceof Error ? error.message : "Quitech could not send the test email.",
      });
    },
  });
  const saveEmailProviderMutation = useMutation({
    mutationFn: saveAdminEmailProvider,
    onSuccess: ({ provider }) => {
      setEmailProviderDraft(provider);
      setEmailAction({
        tone: "ready",
        message: `Email delivery is now using ${provider === "resend" ? t("adminResend") : "SMTP"}.`,
      });
      void integrationStatusQuery.refetch();
    },
    onError: (error) => {
      setEmailAction({
        tone: "blocked",
        message: error instanceof Error ? error.message : "Could not save the email provider.",
      });
    },
  });

  const loadedLevels = levelsQuery.data?.levels;
  const levels = useMemo(() => loadedLevels ?? [], [loadedLevels]);
  const loadedCatalogueSections = catalogueQuery.data?.sections;
  const sections = useMemo(() => loadedCatalogueSections ?? [], [loadedCatalogueSections]);
  const loadedAuditLog = auditQuery.data?.auditLog;
  const auditLog = useMemo(() => loadedAuditLog ?? [], [loadedAuditLog]);
  const fallbackSections = useMemo(() => flattenSections(levels), [levels]);
  const sectionSource = sections.length ? sections : fallbackSections;
  useEffect(() => {
    if (!appUpdateQuery.data) return;
    const settings = appUpdateQuery.data.settings;
    setAppUpdateDraft({
      enabled: settings.enabled,
      minimumVersion: settings.minimumVersion,
      latestVersion: settings.latestVersion,
      required: settings.required,
      storeUrl: settings.storeUrl ?? "",
      message: settings.message,
    });
  }, [appUpdateQuery.data]);
  useEffect(() => {
    if (integrationStatusQuery.data) {
      setEmailProviderDraft(integrationStatusQuery.data.email.provider);
    }
  }, [integrationStatusQuery.data]);

  const loadedLeaderboard = leaderboardQuery.data?.leaderboard;
  const leaderboard = useMemo(() => loadedLeaderboard ?? [], [loadedLeaderboard]);
  const visibleSections = useMemo(() => {
    const term = query.trim().toLowerCase();
    return sectionSource.filter((section) => {
      const inLevel = selectedLevel === "all" || section.levelId === selectedLevel;
      const matches =
        !term ||
        section.title.toLowerCase().includes(term) ||
        section.description.toLowerCase().includes(term) ||
        section.category.toLowerCase().includes(term) ||
        section.levelName.toLowerCase().includes(term);
      return inLevel && matches;
    });
  }, [query, sectionSource, selectedLevel]);
  const sortedSections = useMemo(() => {
    const direction: SortDirection =
      catalogueSort === "title" || catalogueSort === "difficulty" ? "asc" : "desc";
    return sortAdminRows(
      visibleSections,
      (section) =>
        catalogueSort === "title"
          ? section.title
          : catalogueSort === "difficulty"
            ? section.difficulty
            : catalogueSort === "questions"
              ? section.questionCount
              : Number(isEditableSection(section) ? section.published : true),
      direction,
    );
  }, [catalogueSort, visibleSections]);
  const catalogueRows =
    catalogueLimit === "all" ? sortedSections : sortedSections.slice(0, Number(catalogueLimit));
  const sortedUsers = useMemo(() => {
    const users = usersQuery.data?.users ?? [];
    const direction: SortDirection = userSort === "name" ? "asc" : "desc";
    return sortAdminRows(
      users,
      (user) =>
        userSort === "name"
          ? user.displayName
          : userSort === "online"
            ? Number(user.isOnline)
            : userSort === "activity"
              ? user.progressCount + user.leaderboardCount + user.certificateCount
              : new Date(user.createdAt).getTime(),
      direction,
    );
  }, [userSort, usersQuery.data?.users]);
  const sortedCertificates = useMemo(() => {
    const certificates = certificatesQuery.data?.certificates ?? [];
    return sortAdminRows(
      certificates,
      (certificate) =>
        certificateSort === "holder"
          ? certificate.playerName
          : certificateSort === "score"
            ? certificate.percentage
            : new Date(certificate.issuedAt).getTime(),
      certificateSort === "holder" ? "asc" : certificateSort === "oldest" ? "asc" : "desc",
    );
  }, [certificateSort, certificatesQuery.data?.certificates]);
  const sortedLeaderboard = useMemo(() => {
    return sortAdminRows(
      leaderboard,
      (entry) =>
        leaderboardSort === "learner"
          ? entry.playerName
          : leaderboardSort === "time"
            ? entry.timeSpentSeconds
            : leaderboardSort === "completed"
              ? new Date(entry.completedAt).getTime()
              : entry.percentage,
      leaderboardSort === "learner" || leaderboardSort === "time" ? "asc" : "desc",
    );
  }, [leaderboard, leaderboardSort]);
  const sortedFeedback = useMemo(() => {
    const feedback = feedbackQuery.data?.feedback ?? [];
    return sortAdminRows(
      feedback,
      (item) => (feedbackSort === "type" ? item.type : new Date(item.createdAt).getTime()),
      feedbackSort === "type" ? "asc" : feedbackSort === "oldest" ? "asc" : "desc",
    );
  }, [feedbackQuery.data?.feedback, feedbackSort]);

  const totalQuestions = sectionSource.reduce((sum, section) => sum + section.questionCount, 0);
  const totalSections = sectionSource.length;
  const publishedSections = sections.filter((section) => section.published).length;
  const draftSections = sections.filter((section) => section.hasDraftChanges).length;
  const averageQuestions = totalSections ? Math.round(totalQuestions / totalSections) : 0;

  const difficultyCounts = useMemo(() => {
    return difficultyOrder.map((difficulty) => ({
      difficulty,
      count: sectionSource.filter((section) => section.difficulty === difficulty).length,
    }));
  }, [sectionSource]);

  const largestSections = useMemo(() => {
    return sectionSource
      .slice()
      .sort((a, b) => b.questionCount - a.questionCount)
      .slice(0, 5);
  }, [sectionSource]);

  const qaFlags = useMemo(() => {
    const shortDescriptions = sectionSource.filter(
      (section) => section.description.trim().length < 80,
    );
    const nonStandardRuns = sectionSource.filter((section) => section.questionCount !== 500);
    const repeatedTitles = sectionSource.filter((section, index, list) => {
      return (
        list.findIndex(
          (candidate) => candidate.title.toLowerCase() === section.title.toLowerCase(),
        ) !== index
      );
    });

    return [
      {
        label: t("adminShortDescriptions"),
        value: shortDescriptions.length,
        detail: t("adminShortDescriptionsDetail"),
        tone: shortDescriptions.length ? "warning" : "ready",
      },
      {
        label: t("adminCertificateCoverage"),
        value: nonStandardRuns.length,
        detail: t("adminCertificateCoverageDetail"),
        tone: nonStandardRuns.length ? "blocked" : "ready",
      },
      {
        label: t("adminRepeatedTitles"),
        value: repeatedTitles.length,
        detail: t("adminRepeatedTitlesDetail"),
        tone: repeatedTitles.length ? "blocked" : "ready",
      },
    ] satisfies Array<{ label: string; value: number; detail: string; tone: StatusTone }>;
  }, [sectionSource, t]);

  const activity = useMemo(() => summarizeActivity(leaderboard), [leaderboard]);

  const refreshedAt = Math.max(
    levelsQuery.dataUpdatedAt,
    leaderboardQuery.dataUpdatedAt,
    healthQuery.dataUpdatedAt,
    systemMetricsQuery.dataUpdatedAt,
    analyticsQuery.dataUpdatedAt,
  );
  const refreshedLabel = refreshedAt
    ? new Date(refreshedAt).toLocaleString()
    : t("adminWaitingForData");

  const readiness: ReadinessItem[] = [
    {
      label: t("adminQuestionDelivery"),
      detail: t("adminQuestionDeliveryDescription"),
      tone: "ready",
    },
    {
      label: t("adminAdminAuthorization"),
      detail: t("adminAdminAuthorizationDescription"),
      tone: "ready",
    },
    {
      label: t("adminAccountDeletion"),
      detail: t("adminAccountDeletionDescription"),
      tone: "ready",
    },
    {
      label: t("adminLegalPages"),
      detail: t("adminLegalPagesDescription"),
      tone: "ready",
    },
    {
      label: t("adminCatalogueGovernance"),
      detail: t("adminCatalogueGovernanceDescription"),
      tone: "ready",
    },
  ];

  const loading =
    accountQuery.isLoading ||
    (isAdmin &&
      (levelsQuery.isLoading ||
        catalogueQuery.isLoading ||
        auditQuery.isLoading ||
        leaderboardQuery.isLoading ||
        usersQuery.isLoading ||
        certificatesQuery.isLoading ||
        healthQuery.isLoading ||
        systemMetricsQuery.isLoading ||
        analyticsQuery.isLoading ||
        appUpdateQuery.isLoading ||
        feedbackQuery.isLoading));
  const hasLoadError =
    levelsQuery.isError ||
    catalogueQuery.isError ||
    auditQuery.isError ||
    leaderboardQuery.isError ||
    usersQuery.isError ||
    certificatesQuery.isError ||
    healthQuery.isError ||
    systemMetricsQuery.isError ||
    analyticsQuery.isError ||
    appUpdateQuery.isError;
  const failedDataSources = [
    levelsQuery.isError ? "levels" : null,
    catalogueQuery.isError ? "catalogue" : null,
    auditQuery.isError ? "audit log" : null,
    leaderboardQuery.isError ? "leaderboard" : null,
    usersQuery.isError ? "users" : null,
    certificatesQuery.isError ? "certificates" : null,
    healthQuery.isError ? t("adminApiHealth") : null,
    systemMetricsQuery.isError ? "system telemetry" : null,
    analyticsQuery.isError ? "analytics" : null,
    appUpdateQuery.isError ? "app update settings" : null,
    feedbackQuery.isError ? "feedback" : null,
  ].filter((source): source is string => source !== null);
  const apiHealthy = healthQuery.data?.status === "ok";
  const systemMetrics: AdminSystemMetrics | null = systemMetricsQuery.data ?? null;
  const accountContact =
    account?.email ?? account?.phoneE164 ?? account?.displayName ?? t("adminSystemAccessSignedIn");
  const systemStatus = [
    {
      icon: UserRoundCheck,
      label: t("adminAccess"),
      value: t("adminAdminVerified"),
      detail: accountContact,
      tone: "ready",
    },
    {
      icon: Server,
      label: t("adminApiHealth"),
      value: apiHealthy ? t("adminOnline") : t("adminCheck"),
      detail: healthQuery.data?.service ?? t("adminWaitingHealth"),
      tone: apiHealthy ? "ready" : "warning",
    },
    {
      icon: Database,
      label: t("adminDataEndpoints"),
      value:
        levelsQuery.isSuccess && catalogueQuery.isSuccess && leaderboardQuery.isSuccess
          ? t("adminResponding")
          : t("adminLoading"),
      detail: `${formatNumber(totalSections)} sections, ${formatNumber(publishedSections)} published, ${formatNumber(leaderboard.length)} best score entries`,
      tone:
        levelsQuery.isError || catalogueQuery.isError || leaderboardQuery.isError
          ? "blocked"
          : levelsQuery.isSuccess && catalogueQuery.isSuccess && leaderboardQuery.isSuccess
            ? "ready"
            : "warning",
    },
    {
      icon: UsersRound,
      label: t("adminLearnerControls"),
      value: t("adminAccountSafe"),
      detail: t("adminAccountDeletionSafe"),
      tone: "ready",
    },
  ] satisfies Array<{
    icon: LucideIcon;
    label: string;
    value: string;
    detail: string;
    tone: StatusTone;
  }>;

  if (accountQuery.isLoading) {
    return (
      <AdminAccessState
        icon={ShieldCheck}
        title={t("adminCheckingAdminAccess")}
        copy={t("adminCheckingAccountHelp")}
      />
    );
  }

  if (!account) {
    return (
      <AdminAccessState
        icon={LogIn}
        title={t("adminSignInContinue")}
        copy={t("adminSignInHelp")}
        actionHref="/auth?next=/admin"
        actionLabel={t("adminSignIn")}
      />
    );
  }

  if (!isAdmin) {
    return (
      <AdminAccessState
        icon={LockKeyhole}
        title={t("adminAccessRequired")}
        copy={`${accountContact} is signed in, but this account is not marked as an admin.`}
        actionHref="/"
        actionLabel={t("adminBackToQuizzes")}
      />
    );
  }

  return (
    <div className="w-full min-w-0 max-w-full overflow-x-clip bg-background">
      <section className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              Operator console
            </div>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-foreground">
              Admin dashboard
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              Monitor catalogue coverage, learner activity, content quality, access control, and
              production readiness from one place.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs text-muted-foreground">
              <span className="min-w-0 wrap-break-word rounded-md border border-border bg-background px-2.5 py-1">
                Signed in as <span className="font-medium text-foreground">{accountContact}</span>
              </span>
              <span className="rounded-md border border-border bg-background px-2.5 py-1">
                Last refreshed {refreshedLabel}
              </span>
            </div>
          </div>
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
            <a
              href="/"
              className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2.5 text-sm font-medium text-foreground hover:bg-accent sm:py-2"
            >
              View site
            </a>
            <button
              type="button"
              onClick={() => {
                void healthQuery.refetch();
                void levelsQuery.refetch();
                void catalogueQuery.refetch();
                void auditQuery.refetch();
                void leaderboardQuery.refetch();
                void usersQuery.refetch();
                void certificatesQuery.refetch();
                void appUpdateQuery.refetch();
                void systemMetricsQuery.refetch();
                void integrationStatusQuery.refetch();
                void analyticsQuery.refetch();
                void feedbackQuery.refetch();
              }}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-input bg-background px-4 py-2.5 text-sm font-medium text-foreground hover:bg-accent sm:py-2"
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => {
                downloadJson(`quitech-admin-export-${new Date().toISOString().slice(0, 10)}.json`, {
                  exportedAt: new Date().toISOString(),
                  analytics: analyticsQuery.data ?? null,
                  users: usersQuery.data?.users ?? [],
                  certificates: certificatesQuery.data?.certificates ?? [],
                  leaderboard,
                  feedback: feedbackQuery.data?.feedback ?? [],
                  auditLog,
                });
              }}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-input bg-background px-4 py-2.5 text-sm font-medium text-foreground hover:bg-accent sm:py-2"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          </div>
        </div>
      </section>

      <div className="mx-auto min-w-0 max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <nav
          aria-label={t("adminPages")}
          className="sticky top-0 z-20 -mx-4 mb-6 flex gap-1 overflow-x-auto border-b border-border bg-background/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
        >
          {adminAreas.map(([label, href]) => (
            <a
              key={href}
              href={href}
              className="shrink-0 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {label}
            </a>
          ))}
          <a
            href="/learning-admin"
            className="shrink-0 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            Learning content
          </a>
        </nav>

        {hasLoadError && (
          <div className="mb-6 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 text-destructive" />
              <div>
                <p className="font-medium text-foreground">
                  We couldn't load part of the dashboard.
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Failed sections: {failedDataSources.join(", ")}. Try refreshing. If the problem
                  continues, check that the API and database are online.
                </p>
              </div>
            </div>
          </div>
        )}

        <div
          id="admin-overview"
          className="scroll-mt-24 grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-4"
        >
          {systemStatus.map((status) => (
            <StatusCard key={status.label} {...status} />
          ))}
        </div>

        <section
          id="admin-operations"
          className="mt-4 min-w-0 scroll-mt-24 rounded-lg border border-border bg-card p-4 shadow-sm sm:p-5"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-card-foreground">
                {t("adminSystemTelemetry")}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Runtime and database measurements from the API server. Refreshes every 30 seconds.
              </p>
            </div>
            {systemMetrics && (
              <p className="text-xs text-muted-foreground">
                Collected {new Date(systemMetrics.collectedAt).toLocaleTimeString()}
              </p>
            )}
          </div>
          {systemMetrics ? (
            <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                icon={Gauge}
                label={t("adminProcessCpu")}
                value={`${systemMetrics.host.processCpuPercent.toFixed(1)}%`}
                detail={`${systemMetrics.host.cpuCores} CPU cores${systemMetrics.host.loadAverage1m === null ? "" : `, load ${systemMetrics.host.loadAverage1m.toFixed(2)}`}`}
              />
              <MetricCard
                icon={Activity}
                label={t("adminDatabaseSpeed")}
                value={`${systemMetrics.database.latencyMs.toFixed(0)} ms`}
                detail={`${systemMetrics.database.poolIdle}/${systemMetrics.database.poolTotal} connections idle`}
              />
              <MetricCard
                icon={Database}
                label={t("adminDatabaseStorage")}
                value={formatBytes(systemMetrics.database.sizeBytes)}
                detail={`${systemMetrics.database.poolWaiting} connection requests waiting`}
              />
              <MetricCard
                icon={Server}
                label={t("adminMemoryUptime")}
                value={formatBytes(systemMetrics.host.processRssBytes)}
                detail={`${formatUptime(systemMetrics.host.uptimeSeconds)} uptime, ${formatBytes(systemMetrics.host.memoryFreeBytes)} host memory free`}
              />
              <MetricCard
                icon={Database}
                label={t("adminDiskSpace")}
                value={
                  systemMetrics.host.diskFreeBytes === null
                    ? t("adminUnavailable")
                    : formatBytes(systemMetrics.host.diskFreeBytes)
                }
                detail={
                  systemMetrics.host.diskTotalBytes === null
                    ? t("adminDiskMetricsUnavailable")
                    : `${formatBytes(systemMetrics.host.diskTotalBytes)} total capacity`
                }
              />
              <MetricCard
                icon={Activity}
                label={t("adminApiPerformance")}
                value={`${systemMetrics.api.averageLatencyMs.toFixed(0)} ms`}
                detail={`${formatNumber(systemMetrics.api.requestCount)} requests, ${formatNumber(systemMetrics.api.errorCount)} server errors`}
              />
            </div>
          ) : (
            <p className="mt-4 rounded-md border border-border bg-background p-4 text-sm text-muted-foreground">
              System telemetry is unavailable. Check the API and database connection.
            </p>
          )}
        </section>

        <section
          id="admin-integrations"
          className="mt-4 min-w-0 scroll-mt-24 rounded-lg border border-border bg-card p-4 shadow-sm sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <div className="rounded-md bg-primary/10 p-2 text-primary">
                <Activity className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-card-foreground">
                  Email and push health
                </h2>
                <p className="mt-1 text-sm leading-5 text-muted-foreground">
                  Check SMTP, Resend, and Firebase connectivity; choose the active email sender
                  without exposing API keys or passwords.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void integrationStatusQuery.refetch()}
              disabled={integrationStatusQuery.isFetching}
              className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-md border border-input bg-background px-3 text-sm font-medium text-foreground hover:bg-accent disabled:opacity-60"
            >
              <RefreshCw
                className={cn("h-4 w-4", integrationStatusQuery.isFetching && "animate-spin")}
              />
              Run checks
            </button>
          </div>

          {integrationStatusQuery.isLoading ? (
            <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Checking integrations and recent delivery activity…
            </p>
          ) : integrationStatusQuery.error ? (
            <p className="mt-4 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              Could not load integration diagnostics:{" "}
              {integrationStatusQuery.error instanceof Error
                ? integrationStatusQuery.error.message
                : t("adminUnknownApiError")}
            </p>
          ) : integrationStatusQuery.data ? (
            <>
              <div className="mt-4 grid gap-3 rounded-md border border-border bg-background p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <label className="text-xs font-medium text-muted-foreground">
                  Active email provider
                  <select
                    value={emailProviderDraft}
                    onChange={(event) =>
                      setEmailProviderDraft(event.target.value as "smtp" | "resend")
                    }
                    className="mt-1 block min-h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                  >
                    <option value="smtp">{t("adminGmailSmtp")}</option>
                    <option value="resend">{t("adminResend")}</option>
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => saveEmailProviderMutation.mutate(emailProviderDraft)}
                  disabled={
                    saveEmailProviderMutation.isPending ||
                    emailProviderDraft === integrationStatusQuery.data.email.provider
                  }
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saveEmailProviderMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Save provider
                </button>
                <div className="text-xs leading-5 text-muted-foreground sm:col-span-2">
                  <p>
                    SMTP:{" "}
                    {integrationStatusQuery.data.email.providers.smtp.verified
                      ? "ready"
                      : integrationStatusQuery.data.email.providers.smtp.error ||
                        t("adminNotVerified")}
                  </p>
                  <p>
                    Resend:{" "}
                    {integrationStatusQuery.data.email.providers.resend.verified
                      ? `ready · ${integrationStatusQuery.data.email.providers.resend.from}`
                      : integrationStatusQuery.data.email.providers.resend.error ||
                        `not configured · missing ${integrationStatusQuery.data.email.providers.resend.missingVariables.join(", ")}`}
                  </p>
                </div>
              </div>
              <IntegrationHealth status={integrationStatusQuery.data} />
            </>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              Integration diagnostics have not been loaded yet.
            </p>
          )}
        </section>

        <section
          id="admin-messaging"
          className="mt-4 min-w-0 scroll-mt-24 rounded-lg border border-border bg-card p-4 shadow-sm sm:p-5"
        >
          <div className="flex items-center gap-2">
            <Send className="h-5 w-5 text-primary" />
            <h2 className="text-base font-semibold text-card-foreground">
              {t("adminPushNotification")}
            </h2>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Send greetings, learning news, and app or service updates to opted-in mobile devices,
            including visitors who use the app without an account. Do not use this channel for
            promotional offers.
          </p>
          <form
            className="mt-4 grid min-w-0 gap-3 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.5fr)_minmax(0,0.7fr)_auto] lg:items-end"
            onSubmit={(event) => {
              event.preventDefault();
              setPushAction(null);
              sendPushMutation.mutate({
                title: pushDraft.title,
                body: pushDraft.body,
                ...(pushDraft.url ? { url: pushDraft.url } : {}),
              });
            }}
          >
            <label className="min-w-0 text-xs font-medium text-muted-foreground lg:col-span-4">
              Start with a message template
              <select
                value={pushTemplate}
                onChange={(event) => {
                  const template = pushMessageTemplates.find(
                    (item) => item.id === event.target.value,
                  );
                  setPushTemplate(event.target.value);
                  if (template) {
                    setPushDraft({
                      title: template.title,
                      body: template.body,
                      url: template.url,
                    });
                  }
                }}
                className="mt-1 block min-h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
              >
                <option value="">{t("adminChooseTemplate")}</option>
                {pushMessageTemplates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.label}
                  </option>
                ))}
              </select>
              <span className="mt-1 block font-normal">
                Selecting a template fills in the fields below. Review or edit it before sending.
              </span>
            </label>
            <label className="min-w-0 text-xs font-medium text-muted-foreground">
              Title
              <input
                required
                maxLength={80}
                value={pushDraft.title}
                onChange={(event) =>
                  setPushDraft((draft) => ({ ...draft, title: event.target.value }))
                }
                className="mt-1 block w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                placeholder="New challenge available"
              />
            </label>
            <label className="min-w-0 text-xs font-medium text-muted-foreground">
              Message
              <input
                required
                maxLength={240}
                value={pushDraft.body}
                onChange={(event) =>
                  setPushDraft((draft) => ({ ...draft, body: event.target.value }))
                }
                className="mt-1 block w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                placeholder="A fresh practice round is ready when you are."
              />
            </label>
            <label className="min-w-0 text-xs font-medium text-muted-foreground">
              In-app path
              <input
                maxLength={500}
                value={pushDraft.url}
                onChange={(event) =>
                  setPushDraft((draft) => ({ ...draft, url: event.target.value }))
                }
                className="mt-1 block w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                placeholder="/"
              />
            </label>
            <button
              type="submit"
              disabled={sendPushMutation.isPending}
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60 lg:w-auto"
            >
              {sendPushMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Send
            </button>
          </form>
        </section>

        <section className="mt-4 rounded-lg border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-primary" />
            <h2 className="text-base font-semibold text-card-foreground">
              {t("adminEmailLearners")}
            </h2>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Send a considered update to eligible learners. Each email uses their name and respects
            their communication choices.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setEmailAction(null);
                sendEmailTestMutation.mutate();
              }}
              disabled={!account?.email || sendEmailTestMutation.isPending}
              className="inline-flex min-h-9 items-center justify-center gap-2 rounded-md border border-input bg-background px-3 text-sm font-medium text-foreground hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
            >
              {sendEmailTestMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <MailCheck className="h-4 w-4" />
              )}
              Send test to me
            </button>
            <span className="text-xs text-muted-foreground">
              {account?.email ?? t("adminNoEmailAddress")}
            </span>
          </div>
          <form
            className="mt-4 grid gap-4 lg:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault();
              setEmailAction(null);
              sendEmailMutation.mutate({
                ...emailDraft,
                ...(emailDraft.actionLabel ? { actionLabel: emailDraft.actionLabel } : {}),
                ...(emailDraft.actionUrl ? { actionUrl: emailDraft.actionUrl } : {}),
              });
            }}
          >
            <label className="text-xs font-medium text-muted-foreground">
              Message type
              <select
                value={emailDraft.template}
                onChange={(event) =>
                  setEmailDraft((draft) => ({
                    ...draft,
                    template: event.target.value as AdminEmailTemplate,
                  }))
                }
                className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="adminMessage">{t("adminDirectTeamMessage")}</option>
                <option value="newContent">{t("adminNewLearningContent")}</option>
                <option value="appUpdate">{t("adminAppUpdate")}</option>
                <option value="maintenanceNotice">{t("adminMaintenanceNotice")}</option>
                <option value="privacyTermsUpdate">{t("adminPolicyUpdate")}</option>
                <option value="securityNotice">{t("adminSecurityNotice")}</option>
              </select>
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Email subject
              <input
                required
                maxLength={160}
                value={emailDraft.subject}
                onChange={(event) =>
                  setEmailDraft((draft) => ({ ...draft, subject: event.target.value }))
                }
                className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                placeholder="A new topic is ready for you"
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground lg:col-span-2">
              Heading
              <input
                required
                maxLength={160}
                value={emailDraft.title}
                onChange={(event) =>
                  setEmailDraft((draft) => ({ ...draft, title: event.target.value }))
                }
                className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                placeholder="There is something new to explore"
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground lg:col-span-2">
              Message
              <textarea
                required
                rows={5}
                maxLength={5000}
                value={emailDraft.message}
                onChange={(event) =>
                  setEmailDraft((draft) => ({ ...draft, message: event.target.value }))
                }
                className="mt-1 block w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm leading-6 text-foreground"
                placeholder="Write as you would speak to a learner: clear, warm, and useful."
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Button label (optional)
              <input
                maxLength={60}
                value={emailDraft.actionLabel}
                onChange={(event) =>
                  setEmailDraft((draft) => ({ ...draft, actionLabel: event.target.value }))
                }
                className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                placeholder="Explore the new topic"
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Button URL (optional)
              <input
                type="url"
                maxLength={500}
                value={emailDraft.actionUrl}
                onChange={(event) =>
                  setEmailDraft((draft) => ({ ...draft, actionUrl: event.target.value }))
                }
                className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                placeholder="https://quitech.online/"
              />
            </label>
            <div className="flex items-center gap-3 lg:col-span-2">
              <button
                type="submit"
                disabled={sendEmailMutation.isPending}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
              >
                {sendEmailMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Queue email
              </button>
              <span className="text-xs text-muted-foreground">
                Security notices reach all email accounts. Other types follow preferences.
              </span>
            </div>
          </form>
        </section>

        <div className="mt-4 grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            icon={Layers3}
            label={t("adminLearningLevels")}
            value={formatNumber(levels.length)}
            detail={t("adminPublishedCatalogueGroups")}
          />
          <MetricCard
            icon={BookOpen}
            label={t("adminSections")}
            value={formatNumber(totalSections)}
            detail={`${formatNumber(publishedSections)} published, ${formatNumber(draftSections)} drafts`}
          />
          <MetricCard
            icon={FileQuestion}
            label={t("adminQuestions")}
            value={formatNumber(totalQuestions)}
            detail={`${formatNumber(averageQuestions)} average per section`}
          />
          <MetricCard
            icon={Trophy}
            label={t("adminBestScoreEntries")}
            value={formatNumber(leaderboard.length)}
            detail={`${activity.passRate}% estimated pass rate`}
          />
        </div>

        {analyticsQuery.data && (
          <section className="mt-6 rounded-lg border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              <h2 className="text-base font-semibold text-card-foreground">
                {t("adminPlatformAnalytics")}
              </h2>
            </div>
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <label className="text-xs font-medium text-muted-foreground">
                From
                <input
                  type="date"
                  value={analyticsFrom}
                  onChange={(event) => setAnalyticsFrom(event.target.value)}
                  className="mt-1 block rounded-md border border-input bg-background px-2 py-1.5 text-sm text-foreground"
                />
              </label>
              <label className="text-xs font-medium text-muted-foreground">
                To
                <input
                  type="date"
                  value={analyticsTo}
                  onChange={(event) => setAnalyticsTo(event.target.value)}
                  className="mt-1 block rounded-md border border-input bg-background px-2 py-1.5 text-sm text-foreground"
                />
              </label>
              {(analyticsFrom || analyticsTo) && (
                <button
                  type="button"
                  onClick={() => {
                    setAnalyticsFrom("");
                    setAnalyticsTo("");
                  }}
                  className="rounded-md border border-input px-3 py-2 text-xs font-semibold text-foreground hover:bg-accent"
                >
                  Clear dates
                </button>
              )}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              <MetricCard
                icon={UsersRound}
                label={t("adminRegisteredUsers")}
                value={formatNumber(analyticsQuery.data.users.total)}
                detail={`${formatNumber(analyticsQuery.data.users.activeNow)} active sessions now`}
              />
              <MetricCard
                icon={UserRoundCheck}
                label={t("adminNewUsers")}
                value={formatNumber(analyticsQuery.data.users.newLast30Days)}
                detail={`${formatNumber(analyticsQuery.data.users.newToday)} today, ${formatNumber(analyticsQuery.data.users.newLast7Days)} this week`}
              />
              <MetricCard
                icon={Activity}
                label={t("adminQuizAttempts")}
                value={formatNumber(analyticsQuery.data.activity.totalAttempts)}
                detail={`${formatNumber(analyticsQuery.data.activity.attemptsLast7Days)} in the last 7 days`}
              />
              <MetricCard
                icon={Trophy}
                label={t("adminCertificates")}
                value={formatNumber(analyticsQuery.data.activity.certificatesIssued)}
                detail={`${analyticsQuery.data.activity.averageScore}% average score`}
              />
              <MetricCard
                icon={Clock}
                label={t("adminAverageCompletion")}
                value={formatUptime(analyticsQuery.data.activity.averageTimeSeconds)}
                detail={t("adminAverageTimePerAttempt")}
              />
            </div>
            <div className="mt-5 grid gap-5 lg:grid-cols-2">
              <div>
                <h3 className="text-sm font-semibold text-card-foreground">
                  {t("adminTopCountries")}
                </h3>
                <div className="mt-3 space-y-2">
                  {analyticsQuery.data.countries.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{t("adminNoCountryData")}</p>
                  ) : (
                    analyticsQuery.data.countries.map((country) => (
                      <div key={country.countryCode} className="flex justify-between gap-3 text-sm">
                        <span className="text-muted-foreground">{country.countryName}</span>
                        <span className="font-medium text-foreground">
                          {formatNumber(country.attempts)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-card-foreground">
                  Most attempted quizzes
                </h3>
                <div className="mt-3 space-y-2">
                  {analyticsQuery.data.topQuizzes.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{t("adminNoQuizAttempts")}</p>
                  ) : (
                    analyticsQuery.data.topQuizzes.map((quiz) => (
                      <div key={quiz.quizId} className="flex justify-between gap-3 text-sm">
                        <span className="line-clamp-1 text-muted-foreground">{quiz.quizTitle}</span>
                        <span className="shrink-0 font-medium text-foreground">
                          {formatNumber(quiz.attempts)} / {quiz.averageScore}%
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        <div className="mt-6 grid min-w-0 gap-6">
          <section
            id="admin-app-update"
            className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-card"
          >
            <div className="border-b border-border p-5">
              <div className="flex min-w-0 items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-card-foreground">
                    App update controls
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    When enabled, the app reminder opens on every launch until the installed version
                    matches the configured minimum/latest version.
                  </p>
                </div>
              </div>
            </div>
            <div className="p-5">
              {appUpdateQuery.isLoading && (
                <p className="rounded-md border border-border bg-background p-4 text-sm text-muted-foreground">
                  Loading app update settings...
                </p>
              )}
              {appUpdateQuery.isError && (
                <p className="rounded-md border border-destructive/25 bg-destructive/10 p-4 text-sm text-destructive">
                  App update settings could not be loaded. Check that the app-update API route and
                  database migration are deployed.
                </p>
              )}
              {appUpdateDraft && !appUpdateQuery.isError && (
                <div className="space-y-4">
                  <label className="flex min-w-0 items-center justify-between gap-3 rounded-md border border-border bg-background p-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        {t("adminEnableReminder")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Display update prompts on every open while the app is behind the target
                        version.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={appUpdateDraft.enabled}
                      onChange={(event) =>
                        setAppUpdateDraft({ ...appUpdateDraft, enabled: event.target.checked })
                      }
                      className="h-4 w-4 shrink-0 rounded border-input"
                    />
                  </label>

                  <div className="grid min-w-0 gap-4 md:grid-cols-2">
                    <label className="block text-sm font-medium text-foreground">
                      Minimum allowed version
                      <input
                        value={appUpdateDraft.minimumVersion}
                        onChange={(event) =>
                          setAppUpdateDraft({
                            ...appUpdateDraft,
                            minimumVersion: event.target.value,
                          })
                        }
                        className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </label>
                    <label className="block text-sm font-medium text-foreground">
                      Latest app version
                      <input
                        value={appUpdateDraft.latestVersion}
                        onChange={(event) =>
                          setAppUpdateDraft({
                            ...appUpdateDraft,
                            latestVersion: event.target.value,
                          })
                        }
                        className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </label>
                  </div>

                  <label className="flex min-w-0 items-center justify-between gap-3 rounded-md border border-border bg-background p-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        {t("adminBlockUntilUpdate")}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        If on, the dialog is required and can only be dismissed by updating the app.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={appUpdateDraft.required}
                      onChange={(event) =>
                        setAppUpdateDraft({ ...appUpdateDraft, required: event.target.checked })
                      }
                      className="h-4 w-4 shrink-0 rounded border-input"
                    />
                  </label>

                  <label className="block text-sm font-medium text-foreground">
                    Store link or update URL
                    <input
                      value={appUpdateDraft.storeUrl}
                      onChange={(event) =>
                        setAppUpdateDraft({ ...appUpdateDraft, storeUrl: event.target.value })
                      }
                      placeholder="https://apps.apple.com/... or Google Play URL"
                      className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </label>

                  <label className="block text-sm font-medium text-foreground">
                    Reminder message
                    <textarea
                      value={appUpdateDraft.message}
                      onChange={(event) =>
                        setAppUpdateDraft({ ...appUpdateDraft, message: event.target.value })
                      }
                      rows={3}
                      className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </label>

                  <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (!appUpdateDraft) return;
                        void saveAppUpdateMutation.mutateAsync({
                          enabled: appUpdateDraft.enabled,
                          minimumVersion: appUpdateDraft.minimumVersion,
                          latestVersion: appUpdateDraft.latestVersion,
                          required: appUpdateDraft.required,
                          storeUrl: appUpdateDraft.storeUrl || null,
                          message: appUpdateDraft.message,
                        });
                      }}
                      disabled={saveAppUpdateMutation.isPending}
                      className="inline-flex w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                    >
                      {saveAppUpdateMutation.isPending
                        ? t("adminSaving")
                        : t("adminSaveUpdatePolicy")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          <section
            id="admin-catalogue"
            className="min-w-0 scroll-mt-24 rounded-lg border border-border bg-card"
          >
            <div className="border-b border-border p-5">
              <div className="flex min-w-0 flex-col gap-4 2xl:flex-row 2xl:items-center 2xl:justify-between">
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-card-foreground">
                    Catalogue coverage
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Live section inventory grouped by level and difficulty.
                  </p>
                </div>
                <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 2xl:flex 2xl:flex-wrap 2xl:items-center">
                  <label className="relative block w-full min-w-0 2xl:w-64">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="search"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder={t("adminSearchCatalogue")}
                      className="w-full rounded-md border border-input bg-background py-2 pl-9 pr-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </label>
                  <select
                    value={selectedLevel}
                    onChange={(event) => setSelectedLevel(event.target.value)}
                    className="w-full min-w-0 max-w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring 2xl:w-auto"
                  >
                    <option value="all">{t("adminAllLevels")}</option>
                    {levels.map((level) => (
                      <option key={level.id} value={level.id}>
                        {level.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label={t("adminSortCatalogue")}
                    value={catalogueSort}
                    onChange={(event) => setCatalogueSort(event.target.value)}
                    className="w-full min-w-0 max-w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring 2xl:w-auto"
                  >
                    <option value="title">{t("adminTitleAZ")}</option>
                    <option value="questions">{t("adminMostQuestions")}</option>
                    <option value="difficulty">{t("adminDifficulty")}</option>
                    <option value="published">{t("adminPublishedFirst")}</option>
                  </select>
                  <select
                    aria-label={t("adminCatalogueRows")}
                    value={catalogueLimit}
                    onChange={(event) => setCatalogueLimit(event.target.value)}
                    className="w-full min-w-0 max-w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring 2xl:w-auto"
                  >
                    <option value="12">{t("adminRows12")}</option>
                    <option value="25">{t("adminRows25")}</option>
                    <option value="50">{t("adminRows50")}</option>
                    <option value="all">{t("adminAllRows")}</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="min-w-0 overflow-x-auto">
              <table className="w-full min-w-0 table-fixed text-left text-sm sm:min-w-190 sm:table-auto">
                <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-2 py-3 font-medium sm:px-5">{t("adminSection")}</th>
                    <th className="hidden px-5 py-3 font-medium sm:table-cell">
                      {t("adminLevel")}
                    </th>
                    <th className="hidden px-5 py-3 font-medium sm:table-cell">
                      {t("adminDifficulty")}
                    </th>
                    <th className="hidden px-5 py-3 text-right font-medium sm:table-cell">
                      Questions
                    </th>
                    <th className="w-28 px-2 py-3 font-medium sm:w-auto sm:px-5">
                      {t("adminStatus")}
                    </th>
                    <th className="w-16 px-2 py-3 text-right font-medium sm:w-auto sm:px-5">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {catalogueRows.map((section) => {
                    const editable = isEditableSection(section) ? section : null;
                    const isEditing = editingSectionId === section.id && Boolean(editable);
                    const isSaving =
                      saveCatalogueMutation.isPending &&
                      saveCatalogueMutation.variables?.sectionId === section.id;
                    const isPublishing =
                      publishCatalogueMutation.isPending &&
                      publishCatalogueMutation.variables?.sectionId === section.id;
                    const actionDisabled = isSaving || isPublishing || !catalogueDraft;

                    return (
                      <Fragment key={section.id}>
                        <tr>
                          <td className="min-w-0 break-words px-2 py-4 sm:px-5">
                            <p className="font-medium text-card-foreground">{section.title}</p>
                            <p className="mt-1 line-clamp-1 text-xs text-muted-foreground sm:max-w-md">
                              {section.description}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground sm:hidden">
                              {section.levelName} · {section.difficulty} ·{" "}
                              {formatNumber(section.questionCount)} questions
                            </p>
                            {editable?.hasDraftChanges && (
                              <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-300">
                                Draft waiting to publish
                              </p>
                            )}
                          </td>
                          <td className="hidden px-5 py-4 text-muted-foreground sm:table-cell">
                            {section.levelName}
                          </td>
                          <td className="hidden px-5 py-4 sm:table-cell">
                            <span className="rounded-md border border-border bg-background px-2 py-1 text-xs font-medium text-foreground">
                              {section.difficulty}
                            </span>
                          </td>
                          <td className="hidden px-5 py-4 text-right font-medium text-foreground sm:table-cell">
                            {formatNumber(section.questionCount)}
                          </td>
                          <td className="px-2 py-4 sm:px-5">
                            <div className="flex flex-wrap gap-1.5">
                              <span
                                className={cn(
                                  "flex w-fit max-w-full flex-wrap items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium",
                                  editable?.published === false
                                    ? statusClass("warning")
                                    : statusClass("ready"),
                                )}
                              >
                                {editable?.published === false ? (
                                  <EyeOff className="h-3.5 w-3.5" />
                                ) : (
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                )}
                                {editable?.published === false
                                  ? t("adminHidden")
                                  : t("adminAuditPublished")}
                              </span>
                              {editable?.hasDraftChanges && (
                                <span
                                  className={cn(
                                    "rounded-md border px-2 py-1 text-xs font-medium",
                                    statusClass("warning"),
                                  )}
                                >
                                  Draft
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-2 py-4 sm:px-5">
                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={() => {
                                  if (!editable) return;
                                  setEditingSectionId(section.id);
                                  setCatalogueDraft(draftFromSection(editable));
                                  setCatalogueAction(null);
                                }}
                                disabled={!editable}
                                className="inline-flex items-center justify-center gap-1 rounded-md border border-input bg-background px-2 py-2 text-xs font-semibold text-foreground hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60 sm:gap-2 sm:px-3"
                              >
                                <PencilLine className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">{t("adminEdit")}</span>
                              </button>
                            </div>
                          </td>
                        </tr>

                        {isEditing && catalogueDraft && (
                          <tr>
                            <td colSpan={6} className="bg-muted/20 px-5 py-5">
                              <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_240px]">
                                <div className="space-y-3">
                                  <label className="block text-sm font-medium text-foreground">
                                    Section title
                                    <input
                                      value={catalogueDraft.title}
                                      onChange={(event) =>
                                        setCatalogueDraft({
                                          ...catalogueDraft,
                                          title: event.target.value,
                                        })
                                      }
                                      className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-normal text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    />
                                  </label>
                                  <label className="block text-sm font-medium text-foreground">
                                    Description
                                    <textarea
                                      value={catalogueDraft.description}
                                      onChange={(event) =>
                                        setCatalogueDraft({
                                          ...catalogueDraft,
                                          description: event.target.value,
                                        })
                                      }
                                      rows={4}
                                      className="mt-1 w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm font-normal leading-6 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    />
                                  </label>
                                </div>
                                <div className="space-y-3">
                                  <label className="block text-sm font-medium text-foreground">
                                    Difficulty
                                    <select
                                      value={catalogueDraft.difficulty}
                                      onChange={(event) =>
                                        setCatalogueDraft({
                                          ...catalogueDraft,
                                          difficulty: event.target.value as Difficulty,
                                        })
                                      }
                                      className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-normal text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    >
                                      {difficultyOrder.map((difficulty) => (
                                        <option key={difficulty} value={difficulty}>
                                          {difficulty}
                                        </option>
                                      ))}
                                    </select>
                                  </label>
                                  <label className="flex items-center justify-between gap-3 rounded-md border border-border bg-background px-3 py-2 text-sm font-medium text-foreground">
                                    <span className="inline-flex items-center gap-2">
                                      {catalogueDraft.published ? (
                                        <Eye className="h-4 w-4 text-primary" />
                                      ) : (
                                        <EyeOff className="h-4 w-4 text-muted-foreground" />
                                      )}
                                      Visible to learners
                                    </span>
                                    <input
                                      type="checkbox"
                                      checked={catalogueDraft.published}
                                      onChange={(event) =>
                                        setCatalogueDraft({
                                          ...catalogueDraft,
                                          published: event.target.checked,
                                        })
                                      }
                                      className="h-4 w-4 accent-primary"
                                    />
                                  </label>
                                  <div className="flex flex-col gap-2 pt-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        saveCatalogueMutation.mutate({
                                          sectionId: section.id,
                                          draft: catalogueDraft,
                                        })
                                      }
                                      disabled={actionDisabled}
                                      className="inline-flex items-center justify-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm font-semibold text-foreground hover:bg-accent disabled:cursor-not-allowed disabled:opacity-70"
                                    >
                                      {isSaving ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                      ) : (
                                        <Save className="h-4 w-4" />
                                      )}
                                      Save draft
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        publishCatalogueMutation.mutate({
                                          sectionId: section.id,
                                          draft: catalogueDraft,
                                        })
                                      }
                                      disabled={actionDisabled}
                                      className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"
                                    >
                                      {isPublishing ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                      ) : (
                                        <Send className="h-4 w-4" />
                                      )}
                                      Publish
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingSectionId(null);
                                        setCatalogueDraft(null);
                                      }}
                                      disabled={isSaving || isPublishing}
                                      className="inline-flex items-center justify-center rounded-md border border-input bg-background px-3 py-2 text-sm font-semibold text-foreground hover:bg-accent disabled:cursor-not-allowed disabled:opacity-70"
                                    >
                                      Close
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {visibleSections.length > 0 && (
              <div className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
                Showing {formatNumber(catalogueRows.length)} of{" "}
                {formatNumber(visibleSections.length)} matching sections.
              </div>
            )}

            {visibleSections.length === 0 && (
              <div className="p-10 text-center">
                <p className="font-medium text-foreground">{t("adminNoMatchingSections")}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Adjust the search or level filter.
                </p>
              </div>
            )}
          </section>

          <div className="grid min-w-0 gap-6 xl:grid-cols-2">
            <section className="rounded-lg border border-border bg-card p-5">
              <h2 className="text-base font-semibold text-card-foreground">
                {t("adminDifficultyMix")}
              </h2>
              <div className="mt-5 space-y-4">
                {difficultyCounts.map(({ difficulty, count }) => (
                  <div key={difficulty} className="min-w-0">
                    <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
                      <span className="font-medium text-foreground">{difficulty}</span>
                      <span className="shrink-0 text-muted-foreground">{count} sections</span>
                    </div>
                    <div className="mt-2 h-2 min-w-0 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-2 rounded-full bg-primary"
                        style={{ width: `${percent(count, totalSections)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-lg border border-border bg-card p-5">
              <h2 className="text-base font-semibold text-card-foreground">
                {t("adminReadiness")}
              </h2>
              <div className="mt-4 space-y-3">
                {readiness.map((item) => (
                  <div
                    key={item.label}
                    className={cn("min-w-0 rounded-lg border p-3", statusClass(item.tone))}
                  >
                    <p className="break-words text-sm font-semibold">{item.label}</p>
                    <p className="mt-1 break-words text-xs leading-5 opacity-90">{item.detail}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <section className="rounded-lg border border-border bg-card p-5">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              <h2 className="text-base font-semibold text-card-foreground">
                {t("adminLearnerActivity")}
              </h2>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <MiniStat label={t("adminAverageScore")} value={`${activity.averageScore}%`} />
              <MiniStat label={t("adminBestScore")} value={`${activity.bestScore}%`} />
              <MiniStat label={t("adminPassed")} value={formatNumber(activity.passed)} />
              <MiniStat label={t("adminRecentRuns")} value={formatNumber(activity.recent)} />
            </div>
          </section>

          <section className="rounded-lg border border-border bg-card p-5">
            <div className="flex items-center gap-2">
              <Gauge className="h-5 w-5 text-primary" />
              <h2 className="text-base font-semibold text-card-foreground">
                {t("adminContentQa")}
              </h2>
            </div>
            <div className="mt-4 space-y-3">
              {qaFlags.map((flag) => (
                <div
                  key={flag.label}
                  className="flex items-start justify-between gap-4 rounded-md border border-border bg-background p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-foreground">{flag.label}</p>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">{flag.detail}</p>
                  </div>
                  <span
                    className={cn(
                      "rounded-md border px-2 py-1 text-xs font-semibold",
                      statusClass(flag.tone),
                    )}
                  >
                    {flag.value}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-lg border border-border bg-card p-5">
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-primary" />
              <h2 className="text-base font-semibold text-card-foreground">
                {t("adminArchitecture")}
              </h2>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <ArchitectureRow
                label={t("adminBrowser")}
                value={t("adminReactUiOnly")}
                tone="ready"
              />
              <ArchitectureRow
                label={t("adminQuizApi")}
                value={t("adminQuizApiDescription")}
                tone="ready"
              />
              <ArchitectureRow
                label={t("adminAnswers")}
                value={t("adminAnswersDescription")}
                tone="ready"
              />
              <ArchitectureRow
                label={t("adminPersistence")}
                value={t("adminPersistenceDescription")}
                tone={leaderboardQuery.isSuccess ? "ready" : "warning"}
              />
            </div>
          </section>
        </div>

        <section
          id="admin-certificates"
          className="mt-6 scroll-mt-24 rounded-lg border border-border bg-card"
        >
          <div className="flex flex-col gap-3 border-b border-border p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" />
                <h2 className="text-base font-semibold text-card-foreground">
                  Certificate moderation
                </h2>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Review and revoke issued certificates.
              </p>
            </div>
            <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <select
                aria-label={t("adminSortCertificates")}
                value={certificateSort}
                onChange={(event) => setCertificateSort(event.target.value)}
                className="min-w-0 max-w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="newest">{t("adminNewestFirst")}</option>
                <option value="oldest">{t("adminOldestFirst")}</option>
                <option value="score">{t("adminHighestScore")}</option>
                <option value="holder">{t("adminHolderAZ")}</option>
              </select>
              <span className="text-xs text-muted-foreground">
                {certificatesQuery.data?.certificates.length ?? 0} recent
              </span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-190 text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-5 py-3 font-medium">{t("adminHolder")}</th>
                  <th className="px-5 py-3 font-medium">{t("adminQuiz")}</th>
                  <th className="px-5 py-3 font-medium">{t("adminCode")}</th>
                  <th className="px-5 py-3 text-right font-medium">{t("adminAction")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sortedCertificates.map((certificate) => {
                  const confirming = confirmingCertificateCode === certificate.code;
                  const deleting =
                    deleteAdminCertificateMutation.isPending &&
                    deleteAdminCertificateMutation.variables === certificate.code;
                  return (
                    <tr key={certificate.code}>
                      <td className="px-5 py-4">
                        <p className="font-medium text-card-foreground">{certificate.playerName}</p>
                        <p className="text-xs text-muted-foreground">{certificate.percentage}%</p>
                      </td>
                      <td className="px-5 py-4 text-muted-foreground">{certificate.quizTitle}</td>
                      <td className="px-5 py-4 font-mono text-xs text-muted-foreground">
                        {certificate.code}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {confirming ? (
                          <button
                            type="button"
                            onClick={() => deleteAdminCertificateMutation.mutate(certificate.code)}
                            disabled={deleting}
                            className="rounded-md bg-destructive px-3 py-2 text-xs font-semibold text-destructive-foreground disabled:opacity-70"
                          >
                            Confirm revoke
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmingCertificateCode(certificate.code)}
                            className="rounded-md border border-destructive/30 px-3 py-2 text-xs font-semibold text-destructive"
                          >
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section
          id="admin-users"
          className="mt-6 scroll-mt-24 rounded-lg border border-border bg-card"
        >
          <div className="grid min-w-0 gap-4 border-b border-border p-4 sm:p-5 xl:grid-cols-[minmax(0,1fr)_18rem_14rem_auto] xl:items-end">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <UsersRound className="h-5 w-5 text-primary" />
                <h2 className="text-base font-semibold text-card-foreground">
                  {t("adminUserManagement")}
                </h2>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Search accounts and permanently remove their linked progress, scores, and
                certificates.
              </p>
            </div>
            <label className="relative block w-full min-w-0 xl:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={userQuery}
                onChange={(event) => {
                  setUserQuery(event.target.value);
                  setUserOffset(0);
                }}
                placeholder={t("adminSearchUsers")}
                className="w-full rounded-md border border-input bg-background py-2 pl-9 pr-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
            <select
              aria-label={t("adminSortUsers")}
              value={userSort}
              onChange={(event) => setUserSort(event.target.value)}
              className="w-full min-w-0 max-w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
            >
              <option value="newest">{t("adminNewestAccounts")}</option>
              <option value="oldest">{t("adminOldestAccounts")}</option>
              <option value="name">{t("adminNameAZ")}</option>
              <option value="online">{t("adminOnlineFirst")}</option>
              <option value="activity">{t("adminMostLinkedActivity")}</option>
            </select>
            <div className="flex flex-wrap items-center justify-start gap-2 text-xs text-muted-foreground sm:self-end">
              <button
                type="button"
                onClick={() => setUserOffset((offset) => Math.max(0, offset - 50))}
                disabled={userOffset === 0 || usersQuery.isFetching}
                className="rounded-md border border-input px-2 py-1 disabled:opacity-50"
              >
                Previous
              </button>
              <span>
                {userOffset + 1}-{Math.min(userOffset + 50, usersQuery.data?.total ?? 0)} of{" "}
                {usersQuery.data?.total ?? 0}
              </span>
              <button
                type="button"
                onClick={() => setUserOffset((offset) => offset + 50)}
                disabled={userOffset + 50 >= (usersQuery.data?.total ?? 0) || usersQuery.isFetching}
                className="rounded-md border border-input px-2 py-1 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-200 text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-5 py-3 font-medium">{t("adminUser")}</th>
                  <th className="px-5 py-3 font-medium">{t("adminRole")}</th>
                  <th className="px-5 py-3 font-medium">{t("adminPresence")}</th>
                  <th className="px-5 py-3 text-right font-medium">{t("adminLinkedData")}</th>
                  <th className="px-5 py-3 text-right font-medium">{t("adminAction")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sortedUsers.map((adminUser) => {
                  const isConfirming = confirmingUserId === adminUser.id;
                  const isDeleting =
                    deleteAdminUserMutation.isPending &&
                    deleteAdminUserMutation.variables === adminUser.id;
                  return (
                    <tr key={adminUser.id}>
                      <td className="px-5 py-4">
                        {editingUserId === adminUser.id ? (
                          <div className="flex max-w-sm gap-2">
                            <input
                              value={editingUserName}
                              maxLength={80}
                              onChange={(event) => setEditingUserName(event.target.value)}
                              className="min-w-0 flex-1 rounded-md border border-input bg-background px-2 py-1.5 text-sm"
                              aria-label={t("adminEditDisplayName")}
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateAdminUserMutation.mutate({
                                  userId: adminUser.id,
                                  displayName: editingUserName,
                                })
                              }
                              disabled={
                                updateAdminUserMutation.isPending || !editingUserName.trim()
                              }
                              className="rounded-md bg-primary px-2 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-60"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingUserId(null)}
                              className="rounded-md border border-input px-2 py-1.5 text-xs font-semibold"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <p className="font-medium text-card-foreground">
                            {adminUser.displayName}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-muted-foreground">
                          {adminUser.email ?? adminUser.phoneE164 ?? t("adminNoContact")}
                        </p>
                        {temporaryPassword?.userId === adminUser.id && (
                          <div className="mt-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-2 text-xs text-amber-800 dark:text-amber-200">
                            <p>{t("adminTemporaryPasswordShare")}</p>
                            <code className="mt-1 block select-all font-semibold">
                              {temporaryPassword.value}
                            </code>
                            <button
                              type="button"
                              onClick={() => setTemporaryPassword(null)}
                              className="mt-1 underline"
                            >
                              Hide it
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4 text-muted-foreground">{adminUser.role}</td>
                      <td className="px-5 py-4 text-xs text-muted-foreground">
                        <span
                          className={
                            adminUser.isOnline
                              ? "font-semibold text-emerald-600 dark:text-emerald-300"
                              : ""
                          }
                        >
                          {adminUser.isOnline ? t("adminOnline") : t("adminOffline")}
                        </span>
                        <span className="mt-1 block">
                          {adminUser.lastSeen
                            ? `Last seen ${new Date(adminUser.lastSeen).toLocaleString()}`
                            : t("adminNeverSignedIn")}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right text-xs text-muted-foreground">
                        {adminUser.progressCount} progress / {adminUser.leaderboardCount} scores /{" "}
                        {adminUser.certificateCount} certificates
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          {editingUserId !== adminUser.id && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingUserId(adminUser.id);
                                setEditingUserName(adminUser.displayName);
                              }}
                              className="inline-flex items-center justify-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-accent"
                            >
                              <PencilLine className="h-3.5 w-3.5" />
                              Edit name
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => resetAdminPasswordMutation.mutate(adminUser.id)}
                            disabled={resetAdminPasswordMutation.isPending}
                            className="rounded-md border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-500/10 disabled:opacity-60 dark:text-amber-300"
                          >
                            {resetAdminPasswordMutation.isPending
                              ? t("adminGenerating")
                              : t("adminResetPassword")}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateAdminRoleMutation.mutate({
                                userId: adminUser.id,
                                role: adminUser.role === "admin" ? "user" : "admin",
                              })
                            }
                            disabled={
                              adminUser.id === account?.id || updateAdminRoleMutation.isPending
                            }
                            className="rounded-md border border-input px-3 py-2 text-xs font-semibold text-foreground hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {updateAdminRoleMutation.isPending
                              ? t("adminUpdating")
                              : adminUser.role === "admin"
                                ? t("adminRemoveAdmin")
                                : t("adminMakeAdmin")}
                          </button>
                          {isConfirming ? (
                            <>
                              <button
                                type="button"
                                onClick={() => deleteAdminUserMutation.mutate(adminUser.id)}
                                disabled={isDeleting}
                                className="inline-flex items-center justify-center gap-2 rounded-md bg-destructive px-3 py-2 text-xs font-semibold text-destructive-foreground hover:bg-destructive/90 disabled:opacity-70"
                              >
                                {isDeleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                                Confirm delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmingUserId(null)}
                                disabled={isDeleting}
                                className="rounded-md border border-input bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-accent disabled:opacity-70"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmingUserId(adminUser.id)}
                              disabled={adminUser.role === "admin"}
                              className="inline-flex items-center justify-center gap-2 rounded-md border border-destructive/30 bg-background px-3 py-2 text-xs font-semibold text-destructive hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete data
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {(usersQuery.data?.users ?? []).length === 0 && (
            <p className="p-8 text-center text-sm text-muted-foreground">
              {t("adminNoMatchingUsers")}
            </p>
          )}
        </section>

        <section
          id="admin-rankings"
          className="mt-6 scroll-mt-24 rounded-lg border border-border bg-card"
        >
          <div className="grid min-w-0 gap-4 border-b border-border p-4 sm:p-5 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-primary" />
                <h2 className="text-base font-semibold text-card-foreground">Ranking records</h2>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Review public leaderboard entries and remove test or incorrect records.
              </p>
            </div>
            <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <select
                aria-label={t("adminSortRanking")}
                value={leaderboardSort}
                onChange={(event) => setLeaderboardSort(event.target.value)}
                className="min-w-0 max-w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="score">{t("adminHighestScore")}</option>
                <option value="completed">{t("adminMostRecent")}</option>
                <option value="time">{t("adminFastestTime")}</option>
                <option value="learner">{t("adminLearnerAZ")}</option>
              </select>
              <span className="max-w-full break-words rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground">
                {formatNumber(leaderboard.length)} loaded records
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-225 text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-5 py-3 font-medium">{t("adminLearner")}</th>
                  <th className="px-5 py-3 font-medium">{t("adminQuiz")}</th>
                  <th className="px-5 py-3 font-medium">{t("adminLevel")}</th>
                  <th className="px-5 py-3 text-right font-medium">{t("adminScore")}</th>
                  <th className="px-5 py-3 font-medium">{t("adminCompleted")}</th>
                  <th className="px-5 py-3 text-right font-medium">{t("adminAction")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sortedLeaderboard.map((entry) => {
                  const isConfirming = confirmingLeaderboardId === entry.id;
                  const isDeleting =
                    deleteLeaderboardMutation.isPending &&
                    deleteLeaderboardMutation.variables === entry.id;

                  return (
                    <tr key={entry.id}>
                      <td className="px-5 py-4">
                        <p className="font-medium text-card-foreground">{entry.playerName}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {entry.countryName ?? t("adminNoCountry")}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="line-clamp-1 max-w-xs font-medium text-foreground">
                          {entry.quizTitle}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">{entry.quizId}</p>
                      </td>
                      <td className="px-5 py-4 text-muted-foreground">{entry.levelName}</td>
                      <td className="px-5 py-4 text-right">
                        <p className="font-semibold text-foreground">{entry.percentage}%</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {entry.score}/{entry.maxScore} in {formatNumber(entry.timeSpentSeconds)}s
                        </p>
                      </td>
                      <td className="px-5 py-4 text-muted-foreground">
                        {new Date(entry.completedAt).toLocaleString()}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          {isConfirming ? (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setLeaderboardAction(null);
                                  deleteLeaderboardMutation.mutate(entry.id);
                                }}
                                disabled={isDeleting}
                                className="inline-flex items-center justify-center gap-2 rounded-md bg-destructive px-3 py-2 text-xs font-semibold text-destructive-foreground hover:bg-destructive/90 disabled:cursor-not-allowed disabled:opacity-70"
                              >
                                {isDeleting ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="h-3.5 w-3.5" />
                                )}
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmingLeaderboardId(null)}
                                disabled={isDeleting}
                                className="inline-flex items-center justify-center rounded-md border border-input bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-accent disabled:cursor-not-allowed disabled:opacity-70"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setLeaderboardAction(null);
                                setConfirmingLeaderboardId(entry.id);
                              }}
                              className="inline-flex items-center justify-center gap-2 rounded-md border border-destructive/30 bg-background px-3 py-2 text-xs font-semibold text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {leaderboard.length === 0 && (
            <div className="p-10 text-center">
              <p className="font-medium text-foreground">{t("adminNoRankingRecords")}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Scores will appear here after learners submit quizzes.
              </p>
            </div>
          )}
        </section>

        <section
          id="admin-feedback"
          className="mt-6 scroll-mt-24 rounded-lg border border-border bg-card"
        >
          <div className="flex flex-col gap-4 border-b border-border p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Send className="h-5 w-5 text-primary" />
                <h2 className="text-base font-semibold text-card-foreground">
                  {t("adminUserFeedback")}
                </h2>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                See what learners want changed, added, or fixed.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                aria-label={t("adminSortFeedback")}
                value={feedbackSort}
                onChange={(event) => setFeedbackSort(event.target.value)}
                className="max-w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="newest">{t("adminNewestFirst")}</option>
                <option value="oldest">{t("adminOldestFirst")}</option>
                <option value="type">{t("adminTypeAZ")}</option>
              </select>
              <select
                value={feedbackFilter}
                onChange={(event) =>
                  setFeedbackFilter(event.target.value as FeedbackStatus | "all")
                }
                className="max-w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                aria-label={t("adminFilterFeedback")}
              >
                <option value="all">{t("adminAllFeedback")}</option>
                <option value="new">{t("adminNew")}</option>
                <option value="reviewing">{t("adminReviewing")}</option>
                <option value="planned">{t("adminPlanned")}</option>
                <option value="resolved">{t("adminResolved")}</option>
                <option value="dismissed">{t("adminDismissed")}</option>
              </select>
            </div>
          </div>
          <div className="divide-y divide-border">
            {sortedFeedback.map((item) => (
              <article key={item.id} className="p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-border bg-muted/40 px-2 py-1 text-xs font-semibold uppercase text-muted-foreground">
                        {item.type}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(item.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-card-foreground">
                      {item.message}
                    </p>
                    {item.contact && (
                      <p className="mt-2 text-xs text-muted-foreground">Reply to: {item.contact}</p>
                    )}
                  </div>
                  <select
                    value={item.status}
                    disabled={feedbackStatusMutation.isPending}
                    onChange={(event) =>
                      feedbackStatusMutation.mutate({
                        id: item.id,
                        status: event.target.value as FeedbackStatus,
                      })
                    }
                    className="rounded-md border border-input bg-background px-3 py-2 text-xs font-medium text-foreground"
                    aria-label={`Status for feedback ${item.id}`}
                  >
                    <option value="new">{t("adminNew")}</option>
                    <option value="reviewing">{t("adminReviewing")}</option>
                    <option value="planned">{t("adminPlanned")}</option>
                    <option value="resolved">{t("adminResolved")}</option>
                    <option value="dismissed">{t("adminDismissed")}</option>
                  </select>
                </div>
              </article>
            ))}
          </div>
          {(feedbackQuery.data?.feedback ?? []).length === 0 && (
            <div className="p-10 text-center">
              <p className="font-medium text-foreground">{t("adminNothingToReview")}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                New learner messages will show up here.
              </p>
            </div>
          )}
        </section>

        <section
          id="admin-audit"
          className="mt-6 scroll-mt-24 rounded-lg border border-border bg-card p-5"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <History className="h-5 w-5 text-primary" />
              <h2 className="text-base font-semibold text-card-foreground">
                {t("adminRecentAdminChanges")}
              </h2>
            </div>
            <span className="rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground">
              {formatNumber(auditLog.length)} events
            </span>
          </div>
          <div className="mt-4 divide-y divide-border">
            {auditLog.map((entry) => (
              <div
                key={entry.id}
                className="grid gap-2 py-3 text-sm sm:grid-cols-[160px_minmax(0,1fr)_180px]"
              >
                <p className="font-medium text-foreground">{auditActionLabel(entry.action)}</p>
                <p className="text-muted-foreground">{auditDetail(entry)}</p>
                <p className="text-muted-foreground sm:text-right">
                  {new Date(entry.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
          {auditLog.length === 0 && (
            <div className="py-8 text-center">
              <p className="font-medium text-foreground">{t("adminNoAdminChanges")}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Draft saves and publishes will appear here.
              </p>
            </div>
          )}
        </section>

        <section className="mt-6 rounded-lg border border-border bg-card p-5">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-primary" />
            <h2 className="text-base font-semibold text-card-foreground">
              {t("adminLargestSections")}
            </h2>
          </div>
          <div className="mt-5 grid gap-3 lg:grid-cols-5">
            {largestSections.map((section) => (
              <div key={section.id} className="rounded-lg border border-border bg-background p-4">
                <p className="line-clamp-2 min-h-10 text-sm font-semibold text-foreground">
                  {section.title}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">{section.levelName}</p>
                <p className="mt-4 text-2xl font-semibold text-foreground">
                  {formatNumber(section.questionCount)}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function AdminAccessState({
  icon: Icon,
  title,
  copy,
  actionHref,
  actionLabel,
}: {
  icon: LucideIcon;
  title: string;
  copy: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg items-center justify-center px-4 py-16 text-center sm:px-6">
      <div>
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
          <Icon className="h-5 w-5" />
        </span>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{copy}</p>
        {actionHref && actionLabel && (
          <a
            href={actionHref}
            className="mt-6 inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            {actionLabel}
          </a>
        )}
      </div>
    </div>
  );
}

function IntegrationHealth({ status }: { status: AdminIntegrationStatus }) {
  const emailTone: StatusTone = status.email.verified
    ? "ready"
    : status.email.configured
      ? "blocked"
      : "warning";
  const pushTone: StatusTone = status.firebase.verified
    ? status.firebase.devices.enabled
      ? "ready"
      : "warning"
    : status.firebase.configured
      ? "blocked"
      : "warning";
  const emailLabel = status.email.verified
    ? "Connected"
    : status.email.configured
      ? "Check failed"
      : "Not configured";
  const pushLabel = status.firebase.verified
    ? status.firebase.devices.enabled
      ? "Connected"
      : "No enabled devices"
    : status.firebase.configured
      ? "Check failed"
      : "Not configured";

  return (
    <div className="mt-4 min-w-0">
      <p className="text-xs text-muted-foreground">
        Checked {new Date(status.collectedAt).toLocaleString()}
      </p>
      <div className="mt-3 grid min-w-0 gap-3 lg:grid-cols-2">
        <IntegrationCard
          title={`Email (${status.email.provider === "resend" ? "Resend" : "SMTP"})`}
          icon={Mail}
          tone={emailTone}
          label={emailLabel}
        >
          <p>
            {status.email.provider === "resend"
              ? status.email.providers.resend.from
                ? `From: ${status.email.providers.resend.from}`
                : "Resend sender is not set"
              : status.email.host
                ? `${status.email.host}:${status.email.port ?? "invalid port"} · ${status.email.secure ? "implicit TLS" : "STARTTLS"} · certificate verification ${status.email.tlsRejectUnauthorized ? "on" : "off"}`
                : "SMTP host is not set"}
          </p>
          <p className="mt-1">
            From: {status.email.senderConfigured ? "configured" : "missing"} · Reply-to:{" "}
            {status.email.replyToConfigured ? "configured" : "missing"}
          </p>
          {status.email.missingVariables.length > 0 && (
            <p className="mt-1 break-words">
              Missing or invalid: {status.email.missingVariables.join(", ")}
            </p>
          )}
          {status.email.error && (
            <p className="mt-1 break-words text-destructive">{status.email.error}</p>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <MiniStat label="Sent · 24h" value={formatNumber(status.email.activity24Hours.sent)} />
            <MiniStat
              label="Failed · 24h"
              value={formatNumber(status.email.activity24Hours.failed)}
            />
            <MiniStat label="Queued" value={formatNumber(status.email.queue.pending)} />
            <MiniStat label="Failed jobs" value={formatNumber(status.email.queue.failed)} />
          </div>
          {status.email.lastFailure && (
            <IntegrationFailure
              label={`${status.email.lastFailure.template} · ${new Date(status.email.lastFailure.createdAt).toLocaleString()}`}
              error={status.email.lastFailure.errorMessage}
            />
          )}
        </IntegrationCard>

        <IntegrationCard
          title="Firebase Cloud Messaging"
          icon={Send}
          tone={pushTone}
          label={pushLabel}
        >
          <p className="break-all">
            {status.firebase.projectId
              ? `Project: ${status.firebase.projectId}`
              : "Firebase project ID is unavailable"}
          </p>
          {status.firebase.error && (
            <p className="mt-1 break-words text-destructive">{status.firebase.error}</p>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <MiniStat
              label="Enabled devices"
              value={formatNumber(status.firebase.devices.enabled)}
            />
            <MiniStat label="Android" value={formatNumber(status.firebase.devices.android)} />
            <MiniStat label="iOS" value={formatNumber(status.firebase.devices.ios)} />
            <MiniStat label="Web" value={formatNumber(status.firebase.devices.web)} />
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <MiniStat label="Queued" value={formatNumber(status.firebase.queue.pending)} />
            <MiniStat label="Failed jobs" value={formatNumber(status.firebase.queue.failed)} />
          </div>
          {status.firebase.lastFailure && (
            <IntegrationFailure
              label={new Date(status.firebase.lastFailure.createdAt).toLocaleString()}
              error={status.firebase.lastFailure.errorMessage}
            />
          )}
          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            Credential check confirms Firebase service-account access. Actual delivery requires an
            enabled device token and notification permission on the device.
          </p>
        </IntegrationCard>
      </div>
    </div>
  );
}

function IntegrationCard({
  title,
  icon: Icon,
  tone,
  label,
  children,
}: {
  title: string;
  icon: LucideIcon;
  tone: StatusTone;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-md border border-border bg-background p-3 sm:p-4">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <h3 className="flex min-w-0 items-center gap-2 text-sm font-semibold text-foreground">
          <Icon className="h-4 w-4 shrink-0 text-primary" />
          <span className="break-words">{title}</span>
        </h3>
        <span
          className={cn("rounded-full border px-2 py-1 text-xs font-medium", statusClass(tone))}
        >
          {label}
        </span>
      </div>
      <div className="mt-3 min-w-0 break-words text-sm text-muted-foreground">{children}</div>
    </div>
  );
}

function IntegrationFailure({ label, error }: { label: string; error: string | null }) {
  return (
    <div className="mt-3 rounded-md border border-amber-500/25 bg-amber-500/5 p-3">
      <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
        Latest recorded failure · {label}
      </p>
      <p className="mt-1 break-words text-xs leading-5 text-muted-foreground">
        {error || "No error details were recorded."}
      </p>
    </div>
  );
}

function StatusCard({
  icon: Icon,
  label,
  value,
  detail,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  detail: string;
  tone: StatusTone;
}) {
  return (
    <div className="min-w-0 rounded-lg border border-border bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase text-muted-foreground">{label}</p>
          <p className="mt-2 break-words text-base font-semibold text-card-foreground">{value}</p>
        </div>
        <span className={cn("rounded-md border p-2", statusClass(tone))}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 line-clamp-2 text-xs leading-5 text-muted-foreground">{detail}</p>
    </div>
  );
}

function summarizeActivity(entries: LeaderboardEntry[]) {
  const total = entries.length;
  const averageScore = total
    ? Math.round(entries.reduce((sum, entry) => sum + entry.percentage, 0) / total)
    : 0;
  const bestScore = total ? Math.max(...entries.map((entry) => entry.percentage)) : 0;
  const passed = entries.filter((entry) => entry.percentage >= 80).length;
  const recentThreshold = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const recent = entries.filter(
    (entry) => new Date(entry.completedAt).getTime() >= recentThreshold,
  ).length;

  return {
    averageScore,
    bestScore,
    passed,
    recent,
    passRate: percent(passed, total),
  };
}

function MetricCard({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="min-w-0 rounded-lg border border-border bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 text-sm font-medium text-muted-foreground">{label}</p>
        <span className="flex h-9 w-9 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-4 break-words text-3xl font-semibold tracking-tight text-card-foreground">
        {value}
      </p>
      <p className="mt-1 break-words text-sm text-muted-foreground">{detail}</p>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border bg-background p-3">
      <p className="text-xs font-medium uppercase text-muted-foreground">{label}</p>
      <p className="mt-2 text-xl font-semibold text-foreground">{value}</p>
    </div>
  );
}

function ArchitectureRow({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: StatusTone;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-md border border-border bg-background p-3">
      <div>
        <p className="font-medium text-foreground">{label}</p>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">{value}</p>
      </div>
      <span className={cn("rounded-md border px-2 py-1 text-xs font-semibold", statusClass(tone))}>
        {tone === "ready" ? "OK" : tone === "warning" ? "Watch" : "Blocked"}
      </span>
    </div>
  );
}
