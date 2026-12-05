import { createFileRoute, Link } from "@tanstack/react-router";
import { Capacitor } from "@capacitor/core";
import { useQuery } from "@tanstack/react-query";
import { Bell, Database, Loader2, Mail, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { useEffect, useState } from "react";
import { notifications } from "@/lib/notifications";
import { getCurrentUser } from "@/lib/api";
import { useTranslation } from "react-i18next";
import i18n from "@/lib/i18n";

import {
  clearNativeAdAgeGroup,
  enablePushNotifications,
  getGuestPushNotificationsEnabled,
  getNativeAdAgeGroup,
  openNativePrivacyChoices,
  setGuestPushNotificationsEnabled,
  type AdAgeGroup,
} from "@/lib/native-services";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: i18n.t("policyPrivacyMetaTitle") },
      {
        name: "description",
        content: i18n.t("policyPrivacyMetaDescription"),
      },
      { property: "og:title", content: i18n.t("policyPrivacyMetaTitle") },
      { property: "og:description", content: i18n.t("policyPrivacyMetaOgDescription") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PrivacyPage,
});

const collectedData = [
  { title: "policyPrivacyAccountTitle", body: "policyPrivacyAccountBody" },
  { title: "policyPrivacyQuizTitle", body: "policyPrivacyQuizBody" },
  { title: "policyPrivacyDeviceTitle", body: "policyPrivacyDeviceBody" },
  { title: "policyPrivacySupportTitle", body: "policyPrivacySupportBody" },
  { title: "policyPrivacyEmailTitle", body: "policyPrivacyEmailBody" },
  { title: "policyPrivacyAdsTitle", body: "policyPrivacyAdsBody" },
] as const;

const uses = [
  "policyPrivacyUse1",
  "policyPrivacyUse2",
  "policyPrivacyUse3",
  "policyPrivacyUse4",
  "policyPrivacyUse5",
  "policyPrivacyUse6",
] as const;

function PrivacyPage() {
  const { t, i18n: locale } = useTranslation();
  const [openingPrivacyChoices, setOpeningPrivacyChoices] = useState(false);
  const [guestPushEnabled, setGuestPushEnabled] = useState(false);
  const [savingGuestPush, setSavingGuestPush] = useState(false);
  const [adAgeGroup] = useState<AdAgeGroup | null>(() => getNativeAdAgeGroup());
  const isNativeApp = Capacitor.isNativePlatform();
  const accountQuery = useQuery({
    queryKey: ["auth", "me"],
    queryFn: getCurrentUser,
    retry: false,
    enabled: isNativeApp,
  });

  useEffect(() => {
    setGuestPushEnabled(getGuestPushNotificationsEnabled());
  }, []);

  const handlePrivacyChoices = async () => {
    if (openingPrivacyChoices) return;
    setOpeningPrivacyChoices(true);
    try {
      const opened = await openNativePrivacyChoices();
      if (!opened) {
        notifications.info(t("policyPrivacyAllSet"), {
          description: t("policyPrivacyNoAdChoices"),
        });
      }
    } catch {
      notifications.error(t("policyPrivacyOpenChoicesError"), {
        description: t("policyPrivacyTryAgainLater"),
      });
    } finally {
      setOpeningPrivacyChoices(false);
    }
  };

  const handleChangeAgeGroup = () => {
    clearNativeAdAgeGroup();
    window.location.reload();
  };

  const handleGuestPushChange = async () => {
    if (savingGuestPush) return;
    setSavingGuestPush(true);
    try {
      const nextEnabled = !guestPushEnabled;
      if (nextEnabled) {
        const permissionGranted = await enablePushNotifications(true);
        if (!permissionGranted) {
          notifications.info(t("policyPrivacyNotificationsOffTitle"), {
            description: t("policyPrivacyPermissionHelp"),
          });
          return;
        }
      }
      await setGuestPushNotificationsEnabled(nextEnabled);
      setGuestPushEnabled(nextEnabled);
      notifications.success(
        nextEnabled ? t("policyPrivacySubscribed") : t("policyPrivacyNotificationsOff"),
      );
    } catch {
      notifications.error(t("policyPrivacyUpdateNotificationsError"), {
        description: t("policyPrivacyTryAgainLater"),
      });
    } finally {
      setSavingGuestPush(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" />
          {t("policyPrivacyBadge")}
        </span>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          {t("policyPrivacyHeading")}
        </h1>
        <p className="mt-4 text-sm leading-6 text-muted-foreground">
          {t("policyPrivacyIntro", {
            date: new Intl.DateTimeFormat(locale.resolvedLanguage, {
              year: "numeric",
              month: "long",
              day: "numeric",
              timeZone: "UTC",
            }).format(new Date("2026-10-01T00:00:00Z")),
          })}
        </p>
      </div>

      <section className="mt-10 grid gap-4 md:grid-cols-2">
        {collectedData.map((item) => (
          <article key={item.title} className="rounded-lg border border-border bg-card p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-card-foreground">
              <Database className="h-4 w-4 text-primary" />
              {t(item.title)}
            </div>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">{t(item.body)}</p>
          </article>
        ))}
      </section>

      <section className="mt-10 space-y-8">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            {t("policyPrivacyHowWeUse")}
          </h2>
          <ul className="mt-4 space-y-3 text-sm leading-6 text-muted-foreground">
            {uses.map((item) => (
              <li key={item} className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                <span>{t(item)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            {t("policyPrivacySharing")}
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {t("policyPrivacySharingBody")}
          </p>
        </div>

        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            {t("policyPrivacySecurity")}
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {t("policyPrivacySecurityBody")}
          </p>
        </div>

        {isNativeApp && (
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              {t("policyPrivacyNotifications")}
            </h2>
            {accountQuery.isLoading ? (
              <p className="mt-3 text-sm text-muted-foreground">
                {t("policyPrivacyCheckingNotifications")}
              </p>
            ) : accountQuery.data?.user ? (
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                {t("policyPrivacyManageAccount")}{" "}
                <Link to="/wallet" className="font-medium text-primary hover:underline">
                  {t("policyPrivacyAccountSettings")}
                </Link>
                .
              </p>
            ) : (
              <>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
                  {t("policyPrivacyGuestNotifications")}
                </p>
                <button
                  type="button"
                  onClick={() => void handleGuestPushChange()}
                  disabled={savingGuestPush}
                  className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-md border border-input bg-background px-4 text-sm font-medium text-foreground hover:bg-accent disabled:opacity-60"
                >
                  {savingGuestPush ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Bell className="h-4 w-4" />
                  )}
                  {guestPushEnabled
                    ? t("policyPrivacyTurnOffNotifications")
                    : t("policyPrivacyTurnOnNotifications")}
                </button>
              </>
            )}
          </div>
        )}

        {isNativeApp && (
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              {t("policyPrivacyAdsChoices")}
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              {t("policyPrivacyAdsChoicesBody")}
            </p>
            {adAgeGroup && (
              <p className="mt-2 text-xs text-muted-foreground">
                {t("policyPrivacyAgeOnDevice", {
                  age:
                    adAgeGroup === "teen" ? t("policyPrivacyTeenAge") : t("policyPrivacyAdultAge"),
                })}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handlePrivacyChoices()}
                disabled={openingPrivacyChoices}
                className="inline-flex items-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent disabled:opacity-60"
              >
                {openingPrivacyChoices ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <SlidersHorizontal className="h-4 w-4" />
                )}
                {t("policyPrivacyPrivacyChoices")}
              </button>
              <button
                type="button"
                onClick={handleChangeAgeGroup}
                className="inline-flex items-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
              >
                {t("policyPrivacyChangeAge")}
              </button>
            </div>
          </div>
        )}

        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            {t("policyPrivacyContact")}
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {t("policyPrivacyContactBody")}{" "}
            <a
              className="font-medium text-primary hover:underline"
              href="mailto:quitech@saptechug.com"
            >
              quitech@saptechug.com
            </a>
            .
          </p>
          <Link
            to="/support"
            className="mt-4 inline-flex items-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            <Mail className="h-4 w-4" />
            {t("policyPrivacySupportCenter")}
          </Link>
        </div>
      </section>
    </div>
  );
}
