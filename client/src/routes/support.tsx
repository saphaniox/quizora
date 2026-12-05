import { createFileRoute, Link } from "@tanstack/react-router";
import { Bug, FileText, LifeBuoy, Mail, ShieldQuestion } from "lucide-react";
import { FeedbackForm } from "@/components/FeedbackForm";
import { useTranslation } from "react-i18next";

const CONTACT_EMAIL = "quitech@saptechug.com";

export const Route = createFileRoute("/support")({
  head: () => ({
    meta: [
      { title: "Support - Quitech" },
      {
        name: "description",
        content:
          "Contact Quitech support for account, quiz, certificate, privacy, and safety questions.",
      },
      { property: "og:title", content: "Support - Quitech" },
      {
        property: "og:description",
        content: "Get help with Quitech accounts, quizzes, certificates, and privacy requests.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SupportPage,
});

const helpOptions = [
  {
    title: "accountHelp",
    body: "accountHelpDescription",
    icon: LifeBuoy,
  },
  {
    title: "quizCertificateIssue",
    body: "quizCertificateDescription",
    icon: FileText,
  },
  {
    title: "privacySafety",
    body: "privacySafetyDescription",
    icon: ShieldQuestion,
  },
  {
    title: "bugReport",
    body: "bugReportDescription",
    icon: Bug,
  },
] as const;

function SupportPage() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">
          <LifeBuoy className="h-3.5 w-3.5 text-primary" />
          {t("support")}
        </span>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          {t("needAHand")}
        </h1>
        <p className="mt-4 text-sm leading-6 text-muted-foreground">{t("supportIntro")}</p>
      </div>

      <section className="mt-10 grid gap-4 md:grid-cols-2">
        {helpOptions.map(({ title, body, icon: Icon }) => (
          <article key={title} className="rounded-lg border border-border bg-card p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-card-foreground">
              <Icon className="h-4 w-4 text-primary" />
              {t(title)}
            </div>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">{t(body)}</p>
          </article>
        ))}
      </section>

      <div className="mt-10">
        <FeedbackForm />
      </div>

      <section className="mt-10 rounded-lg border border-border bg-card p-6">
        <h2 className="text-xl font-semibold tracking-tight text-card-foreground">
          {t("contactQuitech")}
        </h2>
        <a
          href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(t("support"))}`}
          className="mt-5 inline-flex w-full items-center gap-3 rounded-md border border-input bg-background px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-accent sm:w-auto"
        >
          <Mail className="h-4 w-4 text-primary" />
          {CONTACT_EMAIL}
        </a>
        <p className="mt-4 text-sm leading-6 text-muted-foreground">{t("deleteAccountByEmail")}</p>
        <Link
          to="/wallet"
          className="mt-4 inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          {t("openCertificateWallet")}
        </Link>
      </section>
    </div>
  );
}
