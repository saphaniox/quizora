import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, HeartHandshake, ShieldAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import i18n from "@/lib/i18n";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: i18n.t("policyTermsMetaTitle") },
      {
        name: "description",
        content: i18n.t("policyTermsMetaDescription"),
      },
      { property: "og:title", content: i18n.t("policyTermsMetaTitle") },
      { property: "og:description", content: i18n.t("policyTermsMetaOgDescription") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TermsPage,
});

const terms = [
  { title: "policyTermsWhoCanUseTitle", body: "policyTermsWhoCanUseBody" },
  { title: "policyTermsAccountsTitle", body: "policyTermsAccountsBody" },
  { title: "policyTermsLearningTitle", body: "policyTermsLearningBody" },
  { title: "policyTermsFairUseTitle", body: "policyTermsFairUseBody" },
  { title: "policyTermsAdsTitle", body: "policyTermsAdsBody" },
  { title: "policyTermsChangesTitle", body: "policyTermsChangesBody" },
] as const;

function TermsPage() {
  const { t, i18n: locale } = useTranslation();
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">
          <HeartHandshake className="h-3.5 w-3.5 text-primary" />
          {t("policyTermsBadge")}
        </span>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          {t("policyTermsHeading")}
        </h1>
        <p className="mt-4 text-sm leading-6 text-muted-foreground">
          {t("policyTermsIntro", {
            date: new Intl.DateTimeFormat(locale.resolvedLanguage, {
              year: "numeric",
              month: "long",
              day: "numeric",
              timeZone: "UTC",
            }).format(new Date("2026-08-31T00:00:00Z")),
          })}
        </p>
      </div>

      <section className="mt-10 grid gap-4 md:grid-cols-2">
        {terms.map((item) => (
          <article key={item.title} className="rounded-lg border border-border bg-card p-5">
            <h2 className="text-sm font-semibold text-card-foreground">{t(item.title)}</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">{t(item.body)}</p>
          </article>
        ))}
      </section>

      <section className="mt-10 grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-card-foreground">
            <BadgeCheck className="h-4 w-4 text-primary" />
            {t("policyTermsCertificates")}
          </div>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {t("policyTermsCertificatesBody")}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-card-foreground">
            <ShieldAlert className="h-4 w-4 text-primary" />
            {t("policyTermsNeedHelp")}
          </div>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {t("policyTermsNeedHelpBody")}
          </p>
          <Link
            to="/support"
            className="mt-4 inline-flex items-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            {t("policyTermsContactSupport")}
          </Link>
        </div>
      </section>
    </div>
  );
}
