import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, BookOpenCheck, Loader2, Mail, ShieldCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import i18n from "@/lib/i18n";
import { notifications } from "@/lib/notifications";

import {
  getPublicEmailPreferences,
  savePublicEmailPreferences,
  type EmailPreferences,
} from "@/lib/api";

export const Route = createFileRoute("/email-preferences")({
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search["token"] === "string" ? search["token"] : "",
  }),
  head: () => ({
    meta: [
      { title: `${i18n.t("emailPreferencesMetaTitle")} - Quitech` },
      {
        name: "description",
        content: i18n.t("emailPreferencesMetaDescription"),
      },
    ],
  }),
  component: EmailPreferencesPage,
});

const initialPreferences: EmailPreferences = {
  learningUpdates: true,
  reminders: true,
  productUpdates: true,
};

function EmailPreferencesPage() {
  const { t } = useTranslation();
  const { token } = Route.useSearch();
  const [preferences, setPreferences] = useState(initialPreferences);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (!token) {
      setError("emailPrefsLinkIncomplete");
      setLoading(false);
      return;
    }
    void getPublicEmailPreferences(token)
      .then(({ preferences: loaded }) => {
        if (active) {
          setPreferences(loaded);
          setReady(true);
        }
      })
      .catch(() => {
        if (active) {
          setError("emailPrefsLoadError");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token || saving) return;
    setSaving(true);
    setError("");
    try {
      const result = await savePublicEmailPreferences(token, preferences);
      setPreferences(result.preferences);
      notifications.success(t("prefsSaved"));
    } catch {
      notifications.error(t("prefsSaveError"), {
        description: t("prefsTryAgainSoon"),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-primary">
          <Mail className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-semibold text-foreground">{t("emailPrefsHeading")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("emailPrefsIntro")}</p>
        </div>
      </div>

      {loading ? (
        <div className="mt-8 flex items-center gap-2 border-t border-border py-8 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          {t("emailPrefsLoading")}
        </div>
      ) : error && !ready ? (
        <p className="mt-8 rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {t(error)}
        </p>
      ) : (
        <form onSubmit={(event) => void save(event)} className="mt-8 border-t border-border pt-6">
          <PreferenceChoice
            icon={BookOpenCheck}
            title={t("prefsLearningTitle")}
            description={t("prefsLearningDescription")}
            checked={preferences.learningUpdates}
            onChange={(checked) =>
              setPreferences((current) => ({ ...current, learningUpdates: checked }))
            }
          />
          <PreferenceChoice
            icon={Bell}
            title={t("prefsRemindersTitle")}
            description={t("prefsRemindersDescription")}
            checked={preferences.reminders}
            onChange={(checked) =>
              setPreferences((current) => ({ ...current, reminders: checked }))
            }
          />
          <PreferenceChoice
            icon={Mail}
            title={t("prefsProductTitle")}
            description={t("prefsProductDescription")}
            checked={preferences.productUpdates}
            onChange={(checked) =>
              setPreferences((current) => ({ ...current, productUpdates: checked }))
            }
          />

          <div className="mt-6 flex items-start gap-3 rounded-md border border-border bg-secondary/30 p-4">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p className="text-sm leading-6 text-muted-foreground">
              {t("emailPrefsImportantMessages")}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={saving || !ready}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? t("prefsSaving") : t("prefsSave")}
            </button>
            <Link to="/" className="text-sm font-medium text-primary hover:underline">
              {t("emailPrefsReturn")}
            </Link>
          </div>
        </form>
      )}
    </main>
  );
}

function PreferenceChoice({
  icon: Icon,
  title,
  description,
  checked,
  onChange,
}: {
  icon: typeof Bell;
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-4 border-b border-border py-5 last:border-b-0">
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-secondary text-primary">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-foreground">{title}</span>
        <span className="mt-1 block text-sm leading-6 text-muted-foreground">{description}</span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        aria-label={title}
        className="mt-2 h-5 w-5 shrink-0 accent-primary"
      />
    </label>
  );
}
