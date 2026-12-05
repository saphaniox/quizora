import { useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpenCheck, Check, Lightbulb } from "lucide-react";
import { NativeCatalogueAd } from "@/components/NativeCatalogueAd";
import { revisionNoteGroups } from "@/lib/learning-pages";
import i18n from "@/lib/i18n";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/revision-notes")({
  head: () => ({
    meta: [
      { title: i18n.t("revisionNotesMetaTitle") },
      {
        name: "description",
        content: i18n.t("revisionNotesMetaDescription"),
      },
      { property: "og:title", content: i18n.t("revisionNotesMetaTitle") },
      {
        property: "og:description",
        content: i18n.t("revisionNotesMetaDescription"),
      },
    ],
  }),
  component: RevisionNotesPage,
});

function RevisionNotesPage() {
  const { t, i18n: translationInstance } = useTranslation();
  useEffect(() => {
    document.title = t("revisionNotesMetaTitle");
    document.querySelector('meta[name="description"]')?.setAttribute("content", t("revisionNotesMetaDescription"));
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", t("revisionNotesMetaTitle"));
    document.querySelector('meta[property="og:description"]')?.setAttribute("content", t("revisionNotesMetaDescription"));
  }, [t, translationInstance.language]);
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="flex items-center gap-3">
        <BookOpenCheck className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {t("revisionNotesTitle")}
        </h1>
      </div>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground sm:text-base">
        {t("quizFlowRevisionNotesIntro")}
      </p>

      <div className="mt-6 rounded-lg border border-border bg-muted/30 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div>
            <h2 className="font-semibold text-foreground">{t("revisionNotesUseActively")}</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
                {t("revisionNotesPracticeMethod")}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {revisionNoteGroups.map((group, groupIndex) => {
          const groupNumber = groupIndex + 1;
          return (
          <section
            key={groupNumber}
            className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6"
          >
            <h2 className="text-lg font-semibold text-foreground">
              {t(`revisionNotesGroup${groupNumber}Title`)}
            </h2>
            <p className="mt-1 text-sm leading-5 text-muted-foreground">
              {t(`revisionNotesGroup${groupNumber}Intro`)}
            </p>
            <dl className="mt-4 divide-y divide-border">
              {group.notes.map((_, noteIndex) => (
                <div
                  key={noteIndex}
                  className="grid gap-1 py-3 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] sm:gap-3"
                >
                  <dt className="text-sm font-medium text-foreground">
                    {t(`revisionNotesGroup${groupNumber}Note${noteIndex + 1}Label`)}
                  </dt>
                  <dd className="text-sm text-muted-foreground">
                    {t(`revisionNotesGroup${groupNumber}Note${noteIndex + 1}Text`)}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 rounded-lg border border-border bg-muted/30 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                {t("revisionNotesWorkedExample")}
              </p>
              <p className="mt-2 text-sm font-medium leading-5 text-foreground">
                {t(`revisionNotesGroup${groupNumber}Question`)}
              </p>
              <ol className="mt-3 space-y-2">
                {group.workedExample.steps.map((_, index) => (
                  <li key={index} className="flex gap-2 text-sm leading-5 text-muted-foreground">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-background text-[11px] font-semibold text-foreground">
                      {index + 1}
                    </span>
                    {t(`revisionNotesGroup${groupNumber}Step${index + 1}`)}
                  </li>
                ))}
              </ol>
              <p className="mt-3 flex gap-2 border-t border-border pt-3 text-sm font-medium leading-5 text-foreground">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                {t(`revisionNotesGroup${groupNumber}Answer`)}
              </p>
            </div>
            <p className="mt-3 rounded-md bg-primary/5 p-3 text-xs leading-5 text-muted-foreground">
              <span className="font-semibold text-foreground">
                {t("revisionNotesCheck")}
              </span>{" "}
              {t(`revisionNotesGroup${groupNumber}Reminder`)}
            </p>
          </section>
          );
        })}
      </div>

      <div className="mt-8 rounded-xl border border-primary/20 bg-primary/5 p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-foreground">{t("revisionNotesPracticeTitle")}</h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
          {t("revisionNotesPracticeDescription")}
        </p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          {t("revisionNotesBrowseQuizzes")}
        </Link>
      </div>

      <div className="mt-8">
        <NativeCatalogueAd />
      </div>
    </div>
  );
}
