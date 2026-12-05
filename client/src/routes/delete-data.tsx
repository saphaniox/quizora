import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Mail, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import i18n from "@/lib/i18n";
import type { DeletionTranslationKey } from "@/lib/deletion-translations";

const CONTACT_EMAIL = "quitech@saptechug.com";
const META_TITLE_KEY = "deletionDataMetaTitle";
const META_DESCRIPTION_KEY = "deletionDataMetaDescription";
const META_OG_DESCRIPTION_KEY = "deletionDataOgDescription";

export const Route = createFileRoute("/delete-data")({
  head: () => ({
    meta: [
      { title: `${i18n.t(META_TITLE_KEY)} - Quitech` },
      {
        name: "description",
        content: i18n.t(META_DESCRIPTION_KEY),
      },
      { property: "og:title", content: `${i18n.t(META_TITLE_KEY)} - Quitech` },
      {
        property: "og:description",
        content: i18n.t(META_OG_DESCRIPTION_KEY),
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DeleteDataPage,
});

const deletedDataKeys = [
  "deletionDataRemovableIdentity",
  "deletionDataRemovableQuiz",
  "deletionDataRemovableCountry",
  "deletionDataRemovableCertificates",
] as const;

const retainedDataKeys = [
  "deletionDataRetainedCompliance",
  "deletionDataRetainedCertificates",
] as const;

function DeleteDataPage() {
  const { t } = useTranslation();
  const tDeletion = (key: DeletionTranslationKey, options?: { subject: string }) =>
    options ? t(key, options) : t(key);
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" />
          {tDeletion("deletionDataEyebrow")}
        </span>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          {tDeletion("deletionDataHeading")}
        </h1>
        <p className="mt-4 text-sm leading-6 text-muted-foreground">
          {" "}
          {tDeletion("deletionDataIntro")}
        </p>
      </div>

      <section className="mt-10 rounded-lg border border-primary/40 bg-primary/5 p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-foreground">
          {" "}
          {tDeletion("deletionDataHowToHeading")}
        </h2>
        <ol className="mt-4 space-y-4 text-sm leading-6 text-muted-foreground">
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              1
            </span>
            <span>
              {tDeletion("deletionDataStepEmail")}{" "}
              <a
                className="font-medium text-primary hover:underline"
                href={`mailto:${CONTACT_EMAIL}`}
              >
                {CONTACT_EMAIL}
              </a>
              .
            </span>
          </li>
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              2
            </span>
            <span>
              {tDeletion("deletionDataStepSubject", {
                subject: tDeletion("deletionDataEmailSubject"),
              })}
            </span>
          </li>
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              3
            </span>
            <span>{tDeletion("deletionDataStepVerifyIdentity")}</span>
          </li>
        </ol>
        <a
          href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
            tDeletion("deletionDataEmailSubject"),
          )}`}
          className="mt-6 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <Mail className="h-4 w-4" />
          {tDeletion("deletionDataStartEmail")}
        </a>
      </section>

      <section className="mt-8 grid gap-5 md:grid-cols-2">
        <article className="rounded-lg border border-border bg-card p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-card-foreground">
            <CheckCircle2 className="h-5 w-5 text-primary" />
            {tDeletion("deletionDataCanRemove")}
          </h2>
          <ul className="mt-4 space-y-3 text-sm leading-6 text-muted-foreground">
            {deletedDataKeys.map((key) => (
              <li key={key}>{tDeletion(key)}</li>
            ))}
          </ul>
        </article>
        <article className="rounded-lg border border-border bg-card p-6">
          <h2 className="text-lg font-semibold text-card-foreground">
            {tDeletion("deletionDataMayRetain")}
          </h2>
          <ul className="mt-4 space-y-3 text-sm leading-6 text-muted-foreground">
            {retainedDataKeys.map((key) => (
              <li key={key}>{tDeletion(key)}</li>
            ))}
          </ul>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">
            {tDeletion("deletionDataRetentionDescription")}
          </p>
        </article>
      </section>

      <p className="mt-8 text-sm text-muted-foreground">
        {tDeletion("deletionDataPolicyIntro")}{" "}
        <Link className="font-medium text-primary hover:underline" to="/privacy">
          {tDeletion("deletionDataPrivacyPolicy")}
        </Link>{" "}
        {` ${tDeletion("deletionDataOrVisit")} `}
        <Link className="font-medium text-primary hover:underline" to="/delete-account">
          {tDeletion("deletionDataAccountDeletionPage")}
        </Link>
        .
      </p>
    </div>
  );
}
