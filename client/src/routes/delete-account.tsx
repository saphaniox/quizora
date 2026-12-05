import { createFileRoute, Link } from "@tanstack/react-router";
import { Mail, ShieldCheck, UserRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import i18n from "@/lib/i18n";
import type { DeletionTranslationKey } from "@/lib/deletion-translations";

const CONTACT_EMAIL = "quitech@saptechug.com";
const META_TITLE_KEY = "deletionAccountMetaTitle";
const META_DESCRIPTION_KEY = "deletionAccountMetaDescription";

export const Route = createFileRoute("/delete-account")({
  head: () => ({
    meta: [
      { title: `${i18n.t(META_TITLE_KEY)} - Quitech` },
      {
        name: "description",
        content: i18n.t(META_DESCRIPTION_KEY),
      },
      {
        property: "og:title",
        content: `${i18n.t(META_TITLE_KEY)} - Quitech`,
      },
      {
        property: "og:description",
        content: i18n.t(META_DESCRIPTION_KEY),
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DeleteAccountRequestPage,
});

function DeleteAccountRequestPage() {
  const { t } = useTranslation();
  const tDeletion = (key: DeletionTranslationKey, options?: { subject: string }) =>
    options ? t(key, options) : t(key);
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" />
          {tDeletion("deletionAccountEyebrow")}
        </span>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          {tDeletion("deletionAccountHeading")}
        </h1>
        <p className="mt-4 text-sm leading-6 text-muted-foreground">
          {" "}
          {tDeletion("deletionAccountIntro")}
        </p>
      </div>

      <section className="mt-10 grid gap-5 md:grid-cols-2">
        <article className="rounded-lg border border-border bg-card p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-card-foreground">
            <UserRound className="h-4 w-4 text-primary" />
            {tDeletion("deletionAccountSignedInHeading")}
          </div>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {tDeletion("deletionAccountSignedInDescription")}
          </p>
          <Link
            to="/wallet"
            className="mt-5 inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {tDeletion("deletionAccountOpenWallet")}
          </Link>
        </article>

        <article className="rounded-lg border border-border bg-card p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-card-foreground">
            <Mail className="h-4 w-4 text-primary" />
            {tDeletion("deletionAccountCannotSignIn")}
          </div>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {tDeletion("deletionAccountEmailIntro")}{" "}
            <a
              className="font-medium text-primary hover:underline"
              href={`mailto:${CONTACT_EMAIL}`}
            >
              {CONTACT_EMAIL}
            </a>{" "}
            {tDeletion("deletionAccountEmailInstructions", {
              subject: tDeletion("deletionAccountEmailSubject"),
            })}
          </p>
        </article>
      </section>

      <section className="mt-8 rounded-lg border border-border bg-card p-6">
        <h2 className="text-sm font-semibold text-card-foreground">
          {tDeletion("deletionAccountAfterHeading")}
        </h2>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {tDeletion("deletionAccountAfterDescription")}
        </p>
      </section>
    </div>
  );
}
