import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Award,
  Loader2,
  LogOut,
  Mail,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserRound,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import i18n from "@/lib/i18n";

import { clearAllLocalData, loadCertificates } from "@/lib/attempt-store";
import {
  deleteCurrentAccount,
  getCurrentUser,
  getMyActivity,
  getAccountProgressList,
  getEmailPreferences,
  getPushNotificationPreference,
  logoutAccount,
  saveEmailPreferences,
  savePushNotificationPreference,
  updateCurrentUser,
  changeCurrentPassword,
  type AccountUser,
  type EmailPreferences,
} from "@/lib/api";
import type { Certificate } from "@/types/quiz";
import { notifications } from "@/lib/notifications";
import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { enablePushNotifications } from "@/lib/native-services";

export const Route = createFileRoute("/_authenticated/wallet")({
  head: () => ({
    meta: [
      { title: `${i18n.t("walletMetaTitle")} - Quitech` },
      {
        name: "description",
        content: i18n.t("walletMetaDescription"),
      },
      { property: "og:title", content: `${i18n.t("walletMetaTitle")} - Quitech` },
      { property: "og:description", content: i18n.t("walletOgDescription") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WalletPage,
});

function WalletPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [user, setUser] = useState<AccountUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [emailPreferences, setEmailPreferences] = useState<EmailPreferences | null>(null);
  const [savingEmailPreferences, setSavingEmailPreferences] = useState(false);
  const [pushNotificationsEnabled, setPushNotificationsEnabled] = useState(false);
  const [loadingPushPreferences, setLoadingPushPreferences] = useState(true);
  const [savingPushPreferences, setSavingPushPreferences] = useState(false);

  const toBase64 = (value: string): string => {
    const bytes = new TextEncoder().encode(value);
    let binary = "";
    for (let index = 0; index < bytes.length; index += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
    }
    return btoa(binary);
  };

  useEffect(() => {
    const localCertificates = loadCertificates();
    setCertificates(localCertificates);
    let alive = true;
    void getCurrentUser()
      .then(({ user }) => {
        if (!alive) return;
        setUser(user);
        setDisplayName(user?.displayName ?? "");
        if (!user) {
          setLoadingPushPreferences(false);
          return;
        }
        void getPushNotificationPreference()
          .then(({ enabled }) => {
            if (alive) setPushNotificationsEnabled(enabled);
          })
          .catch(() => {
            if (alive) {
              notifications.error(i18n.t("walletLoadNotificationsError"), {
                description: i18n.t("walletRefreshRetry"),
              });
            }
          })
          .finally(() => {
            if (alive) setLoadingPushPreferences(false);
          });
        if (user.email) {
          void getEmailPreferences()
            .then(({ preferences }) => {
              if (alive) setEmailPreferences(preferences);
            })
            .catch(() => {
              if (alive) {
                notifications.error(i18n.t("walletLoadEmailError"), {
                  description: i18n.t("walletRefreshRetry"),
                });
              }
            });
        }
        void getMyActivity()
          .then(({ certificates }) => {
            if (alive) setCertificates(mergeCertificates(certificates, localCertificates));
          })
          .catch(() => {
            if (alive) {
              notifications.error(i18n.t("walletLoadCertificatesError"), {
                description: i18n.t("walletRefreshRetry"),
              });
            }
          });
      })
      .catch(() => {
        if (alive) {
          notifications.error(i18n.t("walletLoadAccountError"), {
            description: i18n.t("walletRefreshRetry"),
          });
        }
      })
      .finally(() => {
        if (alive) {
          setLoadingUser(false);
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  const handleProfileSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!displayName.trim() || savingProfile) return;
    setSavingProfile(true);
    try {
      const result = await updateCurrentUser(displayName);
      setUser(result.user);
      queryClient.setQueryData(["auth", "me"], { user: result.user });
      notifications.success(t("walletProfileUpdated"));
    } catch {
      notifications.error(t("walletProfileUpdateError"), {
        description: t("walletTryAgainSoon"),
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleExportData = async () => {
    if (!user || exportingData) return;
    setExportingData(true);
    try {
      const [{ history, certificates }, { progress }] = await Promise.all([
        getMyActivity(),
        getAccountProgressList(),
      ]);
      const payload = {
        exportedAt: new Date().toISOString(),
        account: user,
        history,
        certificates,
        progress,
      };
      const json = JSON.stringify(payload, null, 2);
      const filename = "quitech-account-data.json";
      if (Capacitor.isNativePlatform()) {
        const { uri } = await Filesystem.writeFile({
          path: filename,
          data: toBase64(json),
          directory: Directory.Documents,
          recursive: true,
        });
        await Share.share({
          title: t("walletShareTitle"),
          text: t("walletShareText"),
          url: uri,
          dialogTitle: t("walletShareDialogTitle"),
        });
      } else {
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
      }
      notifications.success(t("walletExportReady"), {
        description: t("walletExportReadyDescription"),
      });
    } catch {
      notifications.error(t("walletExportError"), {
        description: t("walletTryAgainSoon"),
      });
    } finally {
      setExportingData(false);
    }
  };

  const handlePasswordChange = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (savingPassword || newPassword.length < 8) return;
    setSavingPassword(true);
    try {
      await changeCurrentPassword(currentPassword, newPassword);
      if (user) {
        const updatedUser = { ...user, mustChangePassword: false };
        setUser(updatedUser);
        queryClient.setQueryData(["auth", "me"], { user: updatedUser });
      }
      setCurrentPassword("");
      setNewPassword("");
      notifications.success(t("walletPasswordChanged"), {
        description: t("walletPasswordChangedDescription"),
      });
    } catch {
      notifications.error(t("walletPasswordChangeError"), {
        description: t("walletCheckCurrentPassword"),
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleEmailPreferencesSave = async () => {
    if (!emailPreferences || savingEmailPreferences) return;
    setSavingEmailPreferences(true);
    try {
      const result = await saveEmailPreferences(emailPreferences);
      setEmailPreferences(result.preferences);
      notifications.success(t("prefsSaved"));
    } catch {
      notifications.error(t("prefsSaveError"), {
        description: t("walletTryAgainSoon"),
      });
    } finally {
      setSavingEmailPreferences(false);
    }
  };

  const handlePushPreferenceChange = async (enabled: boolean) => {
    if (savingPushPreferences) return;
    setSavingPushPreferences(true);
    try {
      if (enabled) {
        const permissionGranted = await enablePushNotifications(true);
        if (!permissionGranted) {
          notifications.error(t("walletNotificationsPermissionError"), {
            description: t("walletNotificationsPermissionHelp"),
          });
          return;
        }
      }
      const result = await savePushNotificationPreference(enabled);
      setPushNotificationsEnabled(result.enabled);
      notifications.success(
        enabled ? t("walletNotificationsEnabled") : t("walletNotificationsDisabled"),
        {
          description: enabled
            ? t("walletNotificationsEnabledDescription")
            : t("walletNotificationsDisabledDescription"),
        },
      );
    } catch {
      notifications.error(t("walletNotificationsUpdateError"), {
        description: t("walletTryAgainSoon"),
      });
    } finally {
      setSavingPushPreferences(false);
    }
  };

  const deletionPhrase = t("walletDeletionPhrase");
  const canDelete =
    Boolean(user) &&
    confirmation.trim().toLocaleLowerCase() === deletionPhrase.toLocaleLowerCase() &&
    !deleting;
  const accountContact = user?.email ?? user?.phoneE164 ?? t("walletNoContactSaved");

  const handleDelete = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canDelete) return;
    setDeleting(true);
    try {
      await deleteCurrentAccount();
      clearAllLocalData();
      setUser(null);
      queryClient.setQueryData(["auth", "me"], { user: null });
      setDeleteOpen(false);
      setConfirmation("");
      notifications.success(t("walletAccountDeleted"), {
        description: t("walletSigningOut"),
      });
      window.setTimeout(() => {
        void navigate({ to: "/", replace: true });
      }, 900);
    } catch {
      notifications.error(t("walletDeleteAccountError"), {
        description: t("walletTryAgainSoon"),
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await logoutAccount();
      setUser(null);
      queryClient.setQueryData(["auth", "me"], { user: null });
      void navigate({ to: "/", replace: true });
    } catch {
      notifications.error(t("walletSignOutError"), {
        description: t("walletTryAgainSoon"),
      });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="flex items-center gap-3">
        <ShieldCheck className="h-6 w-6 text-primary" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {t("walletHeading")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("walletIntro")}</p>
        </div>
      </div>

      {user && (
        <section className="mt-8 rounded-lg border border-border bg-card p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-card-foreground">
                <Settings className="h-4 w-4 text-primary" />
                {t("walletAccountSettings")}
              </div>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                  <UserRound className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="wrap-break-word text-sm font-medium text-card-foreground">
                    {user.displayName}
                  </p>
                  <p className="break-all text-sm text-muted-foreground">{accountContact}</p>
                </div>
                {user.role === "admin" && (
                  <span className="w-fit rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    {t("walletAdminRole")}
                  </span>
                )}
              </div>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground">
                {t("walletAccountExplanation")}
              </p>
              <form onSubmit={(event) => void handleProfileSave(event)} className="mt-5 max-w-md">
                <label
                  htmlFor="wallet-display-name"
                  className="block text-sm font-medium text-foreground"
                >
                  {t("walletDisplayName")}
                </label>
                <div className="mt-2 flex gap-2">
                  <input
                    id="wallet-display-name"
                    value={displayName}
                    maxLength={80}
                    onChange={(event) => setDisplayName(event.target.value)}
                    className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  <button
                    type="submit"
                    disabled={savingProfile || !displayName.trim()}
                    className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
                  >
                    {savingProfile ? t("walletSaving") : t("walletSave")}
                  </button>
                </div>
              </form>
              <Link
                to="/delete-data"
                className="mt-4 inline-flex text-sm font-medium text-primary hover:underline"
              >
                {t("walletRequestDataDeletion")}
              </Link>
              <button
                type="button"
                onClick={() => void handleExportData()}
                disabled={exportingData}
                className="mt-3 inline-flex text-left text-sm font-medium text-primary hover:underline disabled:opacity-60"
              >
                {exportingData ? t("walletPreparingData") : t("walletDownloadData")}
              </button>
              <form
                onSubmit={(event) => void handlePasswordChange(event)}
                className="mt-5 max-w-md rounded-lg border border-border bg-secondary/30 p-4"
              >
                <p className="text-sm font-semibold text-foreground">{t("walletChangePassword")}</p>
                {user.mustChangePassword && (
                  <p className="mt-1 text-sm text-amber-700 dark:text-amber-300">
                    {t("walletTemporaryPasswordNotice")}
                  </p>
                )}
                <input
                  type="password"
                  required
                  minLength={8}
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  placeholder={t("walletCurrentPassword")}
                  aria-label={t("walletCurrentPassword")}
                  className="mt-3 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  placeholder={t("walletNewPassword")}
                  aria-label={t("walletNewPassword")}
                  className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={savingPassword || newPassword.length < 8}
                  className="mt-3 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
                >
                  {savingPassword ? t("walletChanging") : t("walletChangePassword")}
                </button>
              </form>

              {user.email && emailPreferences && (
                <div className="mt-5 max-w-md border-t border-border pt-5">
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-primary" />
                    <p className="text-sm font-semibold text-foreground">{t("prefsHeading")}</p>
                  </div>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {t("walletEmailChoicesDescription")}
                  </p>
                  <div className="mt-3 space-y-3">
                    <WalletEmailChoice
                      label={t("prefsLearningTitle")}
                      checked={emailPreferences.learningUpdates}
                      onChange={(learningUpdates) =>
                        setEmailPreferences((current) =>
                          current ? { ...current, learningUpdates } : current,
                        )
                      }
                    />
                    <WalletEmailChoice
                      label={t("prefsRemindersTitle")}
                      checked={emailPreferences.reminders}
                      onChange={(reminders) =>
                        setEmailPreferences((current) =>
                          current ? { ...current, reminders } : current,
                        )
                      }
                    />
                    <WalletEmailChoice
                      label={t("prefsProductTitle")}
                      checked={emailPreferences.productUpdates}
                      onChange={(productUpdates) =>
                        setEmailPreferences((current) =>
                          current ? { ...current, productUpdates } : current,
                        )
                      }
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleEmailPreferencesSave()}
                    disabled={savingEmailPreferences}
                    className="mt-4 inline-flex items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm font-medium text-foreground hover:bg-accent disabled:opacity-60"
                  >
                    {savingEmailPreferences && <Loader2 className="h-4 w-4 animate-spin" />}
                    {savingEmailPreferences ? t("prefsSaving") : t("prefsSave")}
                  </button>
                </div>
              )}
              <div className="mt-5 max-w-md border-t border-border pt-5">
                <div className="flex items-center gap-2">
                  <Settings className="h-4 w-4 text-primary" />
                  <p className="text-sm font-semibold text-foreground">
                    {t("walletHelpfulUpdates")}
                  </p>
                </div>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  {t("walletHelpfulUpdatesDescription")}
                </p>
                {!Capacitor.isNativePlatform() && (
                  <p className="mt-2 text-sm text-muted-foreground">
                    {t("walletDeviceNotificationsAppOnly")}
                  </p>
                )}
                <div className="mt-3">
                  <WalletEmailChoice
                    label={
                      savingPushPreferences
                        ? t("walletSavingChoice")
                        : t("walletEnableNotifications")
                    }
                    checked={pushNotificationsEnabled}
                    disabled={
                      loadingPushPreferences ||
                      savingPushPreferences ||
                      !Capacitor.isNativePlatform()
                    }
                    onChange={(enabled) => void handlePushPreferenceChange(enabled)}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {loadingUser && (
        <div className="mt-8 flex items-center gap-2 rounded-lg border border-border bg-card p-5 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          {t("walletLoadingAccount")}
        </div>
      )}

      {certificates.length === 0 ? (
        <div className="mt-10 rounded-lg border border-dashed border-border p-8 text-center sm:p-10">
          <Award className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-3 font-medium text-foreground">{t("walletNoCertificates")}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("walletFirstCertificateHint")}</p>
          <Link
            to="/"
            className="mt-6 inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            {t("walletBrowseSections")}
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {certificates.map((certificate) => (
            <Link
              key={certificate.code}
              to="/certificate/$code"
              params={{ code: certificate.code }}
              className="min-w-0 rounded-lg border border-border bg-card p-5 shadow-sm hover:border-primary/40"
            >
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {certificate.levelName}
              </p>
              <h2 className="mt-1 wrap-break-word font-semibold text-card-foreground">
                {certificate.quizTitle}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {t("walletCertificateScore", {
                  category: certificate.category,
                  percentage: certificate.percentage,
                })}
              </p>
              <p className="mt-4 break-all font-mono text-xs text-muted-foreground">
                {certificate.code}
              </p>
            </Link>
          ))}
        </div>
      )}

      {user && (
        <section className="mt-10 border-t border-border pt-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-input bg-background px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent disabled:opacity-60"
            >
              {signingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )}
              {t("walletSignOut")}
            </button>
            <button
              type="button"
              onClick={() => {
                setDeleteOpen((open) => !open);
                setConfirmation("");
              }}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-destructive/30 bg-background px-4 py-2.5 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
            >
              <Trash2 className="h-4 w-4" />
              {t("walletDeleteAccount")}
            </button>
          </div>

          {deleteOpen && (
            <form
              onSubmit={(event) => void handleDelete(event)}
              className="mt-5 rounded-lg border border-destructive/25 bg-destructive/5 p-4 sm:p-5"
            >
              <div className="flex items-start gap-3">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground">
                    {t("walletConfirmDeletion")}
                  </p>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {t("walletDeletionWarning")}
                  </p>
                  <label
                    htmlFor="wallet-delete-confirmation"
                    className="mt-4 block text-sm font-medium text-foreground"
                  >
                    {t("walletTypePhrase", { phrase: deletionPhrase })}
                  </label>
                  <input
                    id="wallet-delete-confirmation"
                    value={confirmation}
                    onChange={(event) => setConfirmation(event.target.value)}
                    placeholder={deletionPhrase}
                    autoComplete="off"
                    className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  <div className="mt-3 grid gap-2 sm:flex sm:flex-wrap">
                    <button
                      type="submit"
                      disabled={!canDelete}
                      className="inline-flex items-center justify-center gap-2 rounded-md bg-destructive px-4 py-2.5 text-sm font-medium text-destructive-foreground transition-colors hover:bg-destructive/90 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {deleting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                      {deleting ? t("walletDeleting") : t("walletPermanentlyDelete")}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteOpen(false);
                        setConfirmation("");
                      }}
                      className="rounded-md border border-input bg-background px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
                    >
                      {t("walletCancel")}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}
        </section>
      )}
    </div>
  );
}

function WalletEmailChoice({
  label,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 text-sm text-foreground">
      <span>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="h-5 w-5 shrink-0 accent-primary"
      />
    </label>
  );
}

function mergeCertificates(accountCertificates: Certificate[], localCertificates: Certificate[]) {
  const seen = new Set<string>();
  return [...accountCertificates, ...localCertificates]
    .filter((certificate) => {
      if (seen.has(certificate.code)) return false;
      seen.add(certificate.code);
      return true;
    })
    .sort((a, b) => new Date(b.issuedAt).getTime() - new Date(a.issuedAt).getTime())
    .slice(0, 50);
}
