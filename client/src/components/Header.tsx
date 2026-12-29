import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import {
  ArrowLeft,
  BadgeCheck,
  Bell,
  BookOpen,
  BookOpenCheck,
  Award,
  GraduationCap,
  CalendarDays,
  History,
  Home,
  LogIn,
  Menu,
  ShieldCheck,
  Trophy,
  UserPlus,
  UserRound,
  X,
} from "lucide-react";
import { Capacitor } from "@capacitor/core";
import { useQuery } from "@tanstack/react-query";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ChangeEvent } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  getCurrentUser,
  saveLanguagePreference,
  savePushNotificationPreference,
  type AccountUser,
} from "@/lib/api";
import {
  enablePushNotifications,
  setNativeBannerSuppressed,
  syncPushNotifications,
} from "@/lib/native-services";
import { changeLanguage, getSavedLanguage, isLanguage, languageOptions } from "@/lib/i18n";
import { useTranslation } from "react-i18next";
import { notifications } from "@/lib/notifications";

const links = [
  { to: "/", label: "quizzes", icon: Home },
  { to: "/learn", label: "learn", icon: GraduationCap },
  { to: "/daily-challenge", label: "dailyChallenge", icon: CalendarDays },
  { to: "/study-guides", label: "studyGuides", icon: BookOpen },
  { to: "/revision-notes", label: "revisionNotes", icon: BookOpenCheck },
  { to: "/leaderboard", label: "leaderboard", icon: Trophy },
  { to: "/history", label: "myProgress", icon: History },
  { to: "/certificate-samples", label: "samples", icon: Award },
  { to: "/certificate", label: "verify", icon: BadgeCheck },
] as const;
const WEB_PUSH_PROMPT_KEY = "quitech_web_push_prompt_decided_v1";

function LanguagePicker({ user }: { user: AccountUser | null }) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();

  const handleChange = async (event: ChangeEvent<HTMLSelectElement>) => {
    const language = event.currentTarget.value;
    if (!isLanguage(language)) return;
    try {
      if (user) {
        const result = await saveLanguagePreference(language);
        queryClient.setQueryData(["auth", "me"], result);
      }
      await changeLanguage(language);
    } catch (error) {
      notifications.error(t("couldnSaveLanguage"), {
        description: error instanceof Error ? error.message : t("pleaseTryAgain"),
      });
    }
  };

  return (
    <label className="inline-flex items-center gap-2 text-sm text-muted-foreground">
      <span className="sr-only">{t("language")}</span>
      <select
        aria-label={t("language")}
        value={i18n.resolvedLanguage ?? "en"}
        onChange={(event) => void handleChange(event)}
        className="h-9 max-w-36 rounded-md border border-input bg-background px-2 text-sm text-foreground"
      >
        {languageOptions.map(({ code, label }) => (
          <option key={code} value={code}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}

function WebPushOptInPrompt({
  userId,
  isLoadingUser,
}: {
  userId: string | undefined;
  isLoadingUser: boolean;
}) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const storageKey = `${WEB_PUSH_PROMPT_KEY}:${userId ?? "visitor"}`;

  useEffect(() => {
    if (
      isLoadingUser ||
      Capacitor.isNativePlatform() ||
      typeof window === "undefined" ||
      !("Notification" in window) ||
      !("serviceWorker" in navigator) ||
      Notification.permission !== "default"
    ) {
      setVisible(false);
      return;
    }
    setVisible(window.localStorage.getItem(storageKey) !== "true");
  }, [isLoadingUser, storageKey]);

  const dismiss = () => {
    window.localStorage.setItem(storageKey, "true");
    setVisible(false);
  };

  const enable = async () => {
    if (saving) return;
    setSaving(true);
    dismiss();
    try {
      const permissionGranted = await enablePushNotifications(true);
      if (!permissionGranted) {
        notifications.info(t("walletNotificationsPermissionError"), {
          description: t("walletNotificationsPermissionHelp"),
        });
        return;
      }
      if (userId) await savePushNotificationPreference(true);
      await syncPushNotifications(Boolean(userId));
      notifications.success(t("walletNotificationsEnabled"), {
        description: t("walletNotificationsEnabledDescription"),
      });
    } catch {
      notifications.error(t("walletNotificationsUpdateError"), {
        description: t("walletTryAgainSoon"),
      });
    } finally {
      setSaving(false);
    }
  };

  if (!visible) return null;

  return (
    <aside
      role="region"
      aria-labelledby="web-push-prompt-title"
      className="fixed inset-x-4 bottom-4 z-[60] mx-auto max-w-lg rounded-xl border border-border bg-background p-4 shadow-xl sm:inset-x-auto sm:right-6 sm:bottom-6"
    >
      <div className="flex items-start gap-3">
        <Bell className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 id="web-push-prompt-title" className="font-semibold text-foreground">
            {t("webPushPromptTitle")}
          </h2>
          <div className="mt-3 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={dismiss}
              className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-3 text-sm font-medium text-foreground hover:bg-accent"
            >
              {t("webPushNotNow")}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void enable()}
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {t("webPushEnable")}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { data, isLoading: isLoadingUser } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: () => getCurrentUser(),
    retry: false,
  });
  const user = data?.user ?? null;
  const userId = user?.id;

  useEffect(() => {
    if (!user?.preferredLanguage) void changeLanguage(getSavedLanguage());
  }, [user?.preferredLanguage]);

  useEffect(() => {
    document.documentElement.lang = i18n.language;
    document.documentElement.dir = i18n.dir();
  }, [i18n, i18n.language]);

  useEffect(() => {
    if (user?.preferredLanguage) void changeLanguage(user.preferredLanguage);
  }, [user?.id, user?.preferredLanguage]);

  useEffect(() => {
    if (!isLoadingUser && (userId || Capacitor.getPlatform() === "web")) {
      void syncPushNotifications(Boolean(userId));
    }
  }, [isLoadingUser, userId]);

  useEffect(() => {
    void setNativeBannerSuppressed(open);
    document.documentElement.dataset["mobileNavigationOpen"] = String(open);
    window.dispatchEvent(new CustomEvent("quitech:mobile-navigation", { detail: open }));
  }, [open]);

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/70 print:hidden">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex min-w-0 items-center gap-2 text-lg font-semibold tracking-tight text-foreground"
          >
            <img
              src="/logo.png"
              alt={t("quitechLogo")}
              className="h-9 w-9 rounded-md object-cover shadow-sm ring-1 ring-border"
            />
            <span className="truncate">Quitech</span>
          </Link>

          <nav className="hidden items-center gap-1 2xl:flex" aria-label={t("mainNavigation")}>
            {links.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                activeProps={{ className: "text-foreground bg-accent" }}
                activeOptions={{ exact: to === "/" }}
              >
                <Icon className="h-4 w-4" />
                {t(label)}
              </Link>
            ))}
            {user?.role === "admin" && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
              >
                <ShieldCheck className="h-4 w-4" />
                {t("admin")}
              </Link>
            )}
            {user ? (
              <Link
                to="/wallet"
                className="inline-flex items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
              >
                <UserRound className="h-4 w-4" />
                {t("account")}
              </Link>
            ) : (
              <div className="ml-2 flex items-center gap-2">
                <Link
                  to="/auth"
                  className="inline-flex items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
                >
                  <LogIn className="h-4 w-4" />
                  {t("signIn")}
                </Link>
                <Link
                  to="/auth"
                  search={{ mode: "signup" }}
                  className="inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  <UserPlus className="h-4 w-4" />
                  {t("createAccount")}
                </Link>
              </div>
            )}
            <LanguagePicker user={user} />
            <ThemeToggle />
          </nav>

          <div className="flex items-center gap-1 2xl:hidden">
            <ThemeToggle />
            <button
              type="button"
              aria-label={t(open ? "closeMenu" : "openMenu")}
              aria-expanded={open}
              onClick={() => setOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {pathname !== "/" && (
          <div className="mx-auto max-w-7xl px-4 pb-2 sm:px-6 lg:px-8">
            <button
              type="button"
              aria-label={t("goBack")}
              title={t("goBack")}
              onClick={() => {
                if (router.history.canGoBack()) router.history.back();
                else void router.navigate({ to: "/" });
              }}
              className="inline-flex h-8 items-center gap-2 rounded-md px-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft className="h-4 w-4" />
              {t("back")}
            </button>
          </div>
        )}

        {open && (
          <nav
            className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-border bg-background px-4 py-2 2xl:hidden"
            aria-label={t("mobileNavigation")}
          >
            <div className="flex items-center justify-between border-b border-border px-3 py-2">
              <span className="text-sm font-medium text-foreground">{t("language")}</span>
              <LanguagePicker user={user} />
            </div>
            {links.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
                activeProps={{ className: "text-foreground bg-accent" }}
                activeOptions={{ exact: to === "/" }}
              >
                <Icon className="h-4 w-4" />
                {t(label)}
              </Link>
            ))}
            {user?.role === "admin" && (
              <Link
                to="/admin"
                onClick={() => setOpen(false)}
                className="mt-2 flex items-center gap-2 rounded-md border border-input bg-background px-3 py-2.5 text-sm font-medium text-foreground hover:bg-accent"
              >
                <ShieldCheck className="h-4 w-4" />
                {t("admin")}
              </Link>
            )}
            {user ? (
              <Link
                to="/wallet"
                onClick={() => setOpen(false)}
                className="mt-2 flex items-center gap-2 rounded-md border border-input bg-background px-3 py-2.5 text-sm font-medium text-foreground hover:bg-accent"
              >
                <UserRound className="h-4 w-4" />
                {t("account")}
              </Link>
            ) : (
              <div className="mt-2 grid gap-2 border-t border-border pt-2">
                <Link
                  to="/auth"
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-md border border-input bg-background px-3 py-2.5 text-sm font-medium text-foreground hover:bg-accent"
                >
                  <LogIn className="h-4 w-4" />
                  {t("signIn")}
                </Link>
                <Link
                  to="/auth"
                  search={{ mode: "signup" }}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-md bg-primary px-3 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                  <UserPlus className="h-4 w-4" />
                  {t("createAccount")}
                </Link>
              </div>
            )}
          </nav>
        )}
      </header>
      <WebPushOptInPrompt userId={userId} isLoadingUser={isLoadingUser} />
    </>
  );
}
