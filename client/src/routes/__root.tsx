import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import appCss from "../styles.css?url";
import { reportError } from "../lib/error-reporting";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AppInstallPrompt } from "@/components/AppInstallPrompt";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { APP_VERSION, compareVersions, isUpdateRequired } from "@/lib/app-version";
import { androidAppUrl } from "@/lib/share-links";
import { getAppUpdateSettings, submitAnswers } from "@/lib/api";
import { loadPendingSubmissions, removePendingSubmission, saveAttempt } from "@/lib/attempt-store";
import { notifications } from "@/lib/notifications";
import { Capacitor } from "@capacitor/core";
import { Browser } from "@capacitor/browser";
import {
  getNativeAdAgeGroup,
  initializeNativePushNotifications,
  initializePushNotificationActions,
  syncPendingPushNotifications,
  syncPushNotifications,
  initializeNativeAds,
  setNativeAdAgeGroup,
  setNativeBannerPlacement,
  setNativeModalSuppressed,
  type AdAgeGroup,
  type NativeBannerPlacement,
} from "@/lib/native-services";

const SITE_URL = "https://quitech.online";

function NotFoundComponent() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">{t("pageNotFound")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t("pageNotFoundDescription")}</p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t("goHome")}
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  const { t } = useTranslation();
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {t("pageDidntLoad")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("pageErrorDescription")}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t("tryAgain")}
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            {t("goHome")}
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#0f172a" },
      { title: "Quitech: Learn, Challenge & Progress" },
      {
        name: "description",
        content:
          "Learn, challenge & progress. Quitech helps you learn, challenge yourself, and track progress across technology, business, science, and general knowledge.",
      },
      { name: "application-name", content: "Quitech: Learn, Challenge & Progress" },
      { name: "author", content: "Quitech" },
      { name: "msvalidate.01", content: "AEDA0A94767F3FB86E4F0C2A6A7D5895" },
      {
        name: "google-site-verification",
        content: "mTUvJ0srBLgs45EEyk1kCPTP6wmwrT4GF-FcBnC5c1s",
      },
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { name: "referrer", content: "strict-origin-when-cross-origin" },
      { property: "og:title", content: "Quitech: Learn, Challenge & Progress" },
      { property: "og:description", content: "Learn, challenge & progress." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: SITE_URL },
      { property: "og:image", content: `${SITE_URL}/logo.png` },
      { property: "og:image:alt", content: "Quitech logo" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "512" },
      { property: "og:image:height", content: "512" },
      { property: "og:site_name", content: "Quitech" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@Quitech" },
      { name: "twitter:title", content: "Quitech: Learn, Challenge & Progress" },
      { name: "twitter:description", content: "Learn, challenge & progress." },
      { name: "twitter:url", content: SITE_URL },
      { name: "twitter:image", content: `${SITE_URL}/logo.png` },
      { name: "twitter:image:alt", content: "Quitech logo" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "canonical", href: SITE_URL },
      { rel: "icon", href: "/quitech-icon-512.png", type: "image/png", sizes: "512x512" },
      { rel: "icon", href: "/favicon.ico?v=2", type: "image/x-icon", sizes: "16x16 32x32 48x48" },
      { rel: "apple-touch-icon", href: "/quitech-icon-512.png", sizes: "512x512" },
      { rel: "mask-icon", href: "/quitech-icon-512.png", color: "#0f172a" },
      { rel: "manifest", href: "/site.webmanifest" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script
          dangerouslySetInnerHTML={{
            __html: `try {
              const savedTheme = localStorage.getItem("quitech-theme");
              document.documentElement.classList.toggle("dark", savedTheme !== "light");
              document.querySelector('meta[name="theme-color"]')?.setAttribute("content", savedTheme === "light" ? "#f8fafc" : "#0f172a");
            } catch {
              document.documentElement.classList.add("dark");
            }`,
          }}
        />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { t } = useTranslation();
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [nativeAgePromptReady, setNativeAgePromptReady] = useState(false);
  const [nativeAdAgeGroup, setNativeAdAgeGroupState] = useState<AdAgeGroup | null>(null);
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [updateDialog, setUpdateDialog] = useState<{
    required: boolean;
    message: string;
    storeUrl: string | null;
    currentVersion: string;
    latestVersion: string;
  } | null>(null);

  useEffect(() => {
    const handlePushNavigation = (event: Event) => {
      const url = (event as CustomEvent<unknown>).detail;
      if (
        typeof url === "string" &&
        url.startsWith("/") &&
        !url.startsWith("//") &&
        !url.includes("\\")
      ) {
        router.history.push(url);
      }
    };
    window.addEventListener("quitech:push-navigation", handlePushNavigation);
    return () => window.removeEventListener("quitech:push-navigation", handlePushNavigation);
  }, [router]);

  useEffect(() => {
    initializePushNotificationActions();
    if (Capacitor.isNativePlatform()) {
      void initializeNativePushNotifications();
      setNativeAdAgeGroupState(getNativeAdAgeGroup());
      setNativeAgePromptReady(true);
    }
  }, []);

  useEffect(() => {
    const syncWhenAvailable = () => {
      if (document.visibilityState === "visible") {
        void syncPendingPushNotifications().catch((error: unknown) =>
          console.warn("Could not sync missed push notifications", error),
        );
      }
    };
    document.addEventListener("visibilitychange", syncWhenAvailable);
    window.addEventListener("focus", syncWhenAvailable);
    window.addEventListener("online", syncWhenAvailable);
    return () => {
      document.removeEventListener("visibilitychange", syncWhenAvailable);
      window.removeEventListener("focus", syncWhenAvailable);
      window.removeEventListener("online", syncWhenAvailable);
    };
  }, []);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let modalOpen = false;
    const syncModalSuppression = () => {
      const isOpen = Boolean(
        document.querySelector(
          '[aria-modal="true"], [role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]',
        ),
      );
      if (isOpen === modalOpen) return;

      modalOpen = isOpen;
      document.documentElement.dataset["nativeModalOpen"] = String(isOpen);
      window.dispatchEvent(new CustomEvent("quitech:modal-overlay", { detail: isOpen }));
      void setNativeModalSuppressed(isOpen);
    };

    const observer = new MutationObserver(syncModalSuppression);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-modal", "data-state"],
    });
    syncModalSuppression();

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!nativeAdAgeGroup) return;
    void initializeNativeAds();
  }, [nativeAdAgeGroup]);

  useEffect(() => {
    const bannerRoutes: Record<string, NativeBannerPlacement> = {
      "/": "home",
      "/leaderboard": "leaderboard",
      "/history": "history",
    };
    void setNativeBannerPlacement(bannerRoutes[pathname] ?? null);
  }, [pathname]);

  const selectNativeAdAgeGroup = (ageGroup: AdAgeGroup) => {
    setNativeAdAgeGroup(ageGroup);
    setNativeAdAgeGroupState(ageGroup);
  };

  useEffect(() => {
    let active = true;
    async function retryPendingSubmissions() {
      let recovered = 0;
      for (const pending of loadPendingSubmissions()) {
        if (!active) return;
        try {
          const { result } = await submitAnswers(pending.payload);
          saveAttempt({ ...pending.attempt, result });
          removePendingSubmission(pending.id);
          recovered += 1;
        } catch {
          break;
        }
      }
      if (recovered > 0) {
        notifications.success(t("backOnline"), {
          description:
            recovered === 1 ? t("syncedOneResult") : t("syncedManyResults", { count: recovered }),
        });
      }
    }
    void retryPendingSubmissions();
    return () => {
      active = false;
    };
  }, [t]);

  useEffect(() => {
    let active = true;

    async function checkForAppUpdate() {
      if (Capacitor.getPlatform() !== "android") return;

      try {
        const { settings } = await getAppUpdateSettings();
        if (!active || !settings.enabled) return;

        const currentVersion = APP_VERSION;
        const minimumVersion = settings.minimumVersion || currentVersion;
        const latestVersion = settings.latestVersion || currentVersion;

        const shouldPrompt = isUpdateRequired(currentVersion, minimumVersion, latestVersion);
        if (!shouldPrompt) return;

        const required = settings.required && compareVersions(currentVersion, latestVersion) < 0;

        setUpdateDialog({
          required,
          message: settings.message || t("newVersionReady"),
          storeUrl: settings.storeUrl,
          currentVersion,
          latestVersion,
        });
        setUpdateDialogOpen(true);
      } catch {
        // Ignore app-update checks when the API is unavailable or the user is signed out.
      }
    }

    void checkForAppUpdate();
    return () => {
      active = false;
    };
  }, [t]);

  const handleUpdate = () => {
    const storeUrl = Capacitor.isNativePlatform() ? androidAppUrl : updateDialog?.storeUrl;
    if (storeUrl) {
      if (Capacitor.isNativePlatform()) {
        void Browser.open({ url: storeUrl });
      } else {
        window.open(storeUrl, "_blank", "noopener,noreferrer");
      }
      return;
    }
    window.location.reload();
  };

  const requiredUpdateActive = Boolean(updateDialog?.required && updateDialogOpen);

  if (requiredUpdateActive) {
    return (
      <QueryClientProvider client={queryClient}>
        <div className="flex min-h-screen items-center justify-center bg-background px-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-center shadow-lg">
            <h1 className="text-2xl font-semibold text-foreground">{t("updateNeeded")}</h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {updateDialog?.message || t("updateRequiredDescription")}
            </p>
            <p className="mt-4 text-xs text-muted-foreground">
              {t("currentVersion")} {updateDialog?.currentVersion ?? APP_VERSION} ·{" "}
              {t("latestVersion")} {updateDialog?.latestVersion ?? APP_VERSION}
            </p>
            <button
              type="button"
              onClick={handleUpdate}
              className="mt-6 inline-flex w-full items-center justify-center rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              {Capacitor.isNativePlatform() ? t("checkPlayUpdate") : t("updateNow")}
            </button>
          </div>
        </div>
      </QueryClientProvider>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex min-h-screen flex-col bg-background">
        <Header />
        <main className="flex-1">
          <Outlet />
        </main>
        <Footer />
        {!Capacitor.isNativePlatform() && <AppInstallPrompt />}

        <AlertDialog open={nativeAgePromptReady && !nativeAdAgeGroup}>
          <AlertDialogContent onEscapeKeyDown={(event) => event.preventDefault()}>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("chooseAgeGroup")}</AlertDialogTitle>
              <AlertDialogDescription>{t("ageGroupDescription")}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="grid grid-cols-2 gap-2 sm:grid-cols-2 sm:space-x-0">
              <AlertDialogAction
                className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/80"
                onClick={() => selectNativeAdAgeGroup("teen")}
              >
                13-17
              </AlertDialogAction>
              <AlertDialogAction className="w-full" onClick={() => selectNativeAdAgeGroup("adult")}>
                {t("adultAge")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog
          open={updateDialogOpen}
          onOpenChange={(open) => {
            if (updateDialog?.required) return;
            setUpdateDialogOpen(open);
            if (!open && updateDialog && !updateDialog.required) {
              setUpdateDialog(null);
            }
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("updateAvailable")}</AlertDialogTitle>
              <AlertDialogDescription>
                {updateDialog?.message || t("newVersionReady")}
                {updateDialog && (
                  <span className="mt-2 block text-xs text-muted-foreground">
                    {t("currentVersion")} {updateDialog.currentVersion} · {t("latestVersion")}{" "}
                    {updateDialog.latestVersion}
                  </span>
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              {!updateDialog?.required && (
                <AlertDialogCancel onClick={() => setUpdateDialog(null)}>
                  {t("later")}
                </AlertDialogCancel>
              )}
              <AlertDialogAction onClick={handleUpdate}>
                {updateDialog?.required ? t("updateNow") : t("update")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </QueryClientProvider>
  );
}
