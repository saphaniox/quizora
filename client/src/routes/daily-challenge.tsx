import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { NativeCatalogueAd } from "@/components/NativeCatalogueAd";
import { getLevels } from "@/lib/api";
import {
  getDailyChallengeProgress,
  loadDailyChallengeProgress,
} from "@/lib/daily-challenge-progress";
import { offlineCatalogue } from "@/lib/offline-catalogue";
import i18n from "@/lib/i18n";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/daily-challenge")({
  head: () => ({
    meta: [
      { title: i18n.t("dailyChallengeMetaTitle") },
      {
        name: "description",
        content: i18n.t("dailyChallengeMetaDescription"),
      },
      { property: "og:title", content: i18n.t("dailyChallengeMetaTitle") },
      {
        property: "og:description",
        content: i18n.t("dailyChallengeMetaDescription"),
      },
    ],
  }),
  component: DailyChallengePage,
});

function DailyChallengePage() {
  const { t, i18n } = useTranslation();
  const day = new Date().toISOString().slice(0, 10);
  const [challengeProgress, setChallengeProgress] = useState(() =>
    getDailyChallengeProgress([], day),
  );
  useEffect(() => {
    document.title = t("dailyChallengeMetaTitle");
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", t("dailyChallengeMetaDescription"));
    document
      .querySelector('meta[property="og:title"]')
      ?.setAttribute("content", t("dailyChallengeMetaTitle"));
    document
      .querySelector('meta[property="og:description"]')
      ?.setAttribute("content", t("dailyChallengeMetaDescription"));
  }, [t, i18n.language]);
  useEffect(() => {
    setChallengeProgress(loadDailyChallengeProgress(day));
  }, [day]);
  const { data } = useQuery({
    queryKey: ["levels"],
    queryFn: getLevels,
    initialData: offlineCatalogue,
    staleTime: 0,
  });

  const sections = data.levels.flatMap((level) => level.sections);
  let hash = 0;
  for (const character of day) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  const featured = sections.length ? sections[hash % sections.length] : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="flex items-center gap-3">
        <CalendarDays className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {t("dailyChallengeTitle")}
        </h1>
      </div>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground sm:text-base">
        {t("dailyChallengeIntro")}
      </p>

      <section
        aria-label={t("dailyChallengeProgressLabel")}
        className="mt-5 rounded-lg border border-border bg-card p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-foreground">
            {t("dailyChallengeStreak", { count: challengeProgress.streak })}
          </p>
          <div className="text-sm text-muted-foreground">
            {challengeProgress.completedToday && <p>{t("dailyChallengeCompletedToday")}</p>}
            <p>
              {challengeProgress.milestoneReached
                ? t("dailyChallengeMilestoneReached", {
                    target: challengeProgress.milestoneTarget,
                  })
                : t("dailyChallengeMilestoneProgress", {
                    completed: challengeProgress.milestoneProgress,
                    target: challengeProgress.milestoneTarget,
                  })}
            </p>
          </div>
        </div>
        <div
          aria-label={t("dailyChallengeProgressLabel")}
          aria-valuemax={challengeProgress.milestoneTarget}
          aria-valuemin={0}
          aria-valuenow={challengeProgress.milestoneProgress}
          className="mt-3 h-2 overflow-hidden rounded-full bg-muted"
          role="progressbar"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width]"
            style={{
              width: `${(challengeProgress.milestoneProgress / challengeProgress.milestoneTarget) * 100}%`,
            }}
          />
        </div>
      </section>

      {featured ? (
        <>
          <section className="mt-6 overflow-hidden rounded-xl border border-primary/25 bg-card shadow-sm">
            <div className="border-b border-border bg-primary/5 px-5 py-4 sm:px-7">
              <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                <Sparkles className="h-3.5 w-3.5" />
                {new Intl.DateTimeFormat(i18n.resolvedLanguage ?? "en", {
                  dateStyle: "long",
                  timeZone: "UTC",
                }).format(new Date(`${day}T12:00:00Z`))}{" "}
                · {t("dailyChallengeUtc")}
              </span>
              <p className="mt-4 text-sm font-medium text-muted-foreground">
                {featured.levelName} · {featured.category}
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
                {featured.title}
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
                {featured.description}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground">
                  {t("dailyChallengePracticeRound")}
                </span>
                <span className="rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground">
                  {t(
                    featured.difficulty === "Easy"
                      ? "dailyChallengeDifficultyEasy"
                      : featured.difficulty === "Medium"
                        ? "dailyChallengeDifficultyMedium"
                        : featured.difficulty === "Hard"
                          ? "dailyChallengeDifficultyHard"
                          : "dailyChallengePracticeRound",
                  )}{" "}
                  {t("dailyChallengeLevel")}
                </span>
              </div>
            </div>
            <div className="p-5 sm:p-7">
              <h3 className="font-semibold text-foreground">{t("dailyChallengeMakeMost")}</h3>
              <ul className="mt-3 grid gap-3 sm:grid-cols-3">
                {["dailyChallengeTipOne", "dailyChallengeTipTwo", "dailyChallengeTipThree"].map(
                  (key) => (
                    <li key={key} className="flex gap-2 text-sm leading-5 text-muted-foreground">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      {t(key)}
                    </li>
                  ),
                )}
              </ul>
              <Link
                to="/quizzes/$id"
                params={{ id: featured.id }}
                search={{ dailyChallengeDate: day }}
                className="mt-6 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                {t("dailyChallengeStart")} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </section>

          <section className="mt-7 grid gap-4 sm:grid-cols-2">
            <article className="rounded-lg border border-border bg-card p-5">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-foreground">{t("dailyChallengeAfterQuiz")}</h3>
              </div>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {t("dailyChallengeReviewAdvice")}
              </p>
              <Link
                to="/revision-notes"
                className="mt-3 inline-flex text-sm font-semibold text-primary hover:underline"
              >
                {t("dailyChallengeBrowseNotes")} <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </article>
            <article className="rounded-lg border border-border bg-card p-5">
              <div className="flex items-center gap-2">
                <RotateCcw className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-foreground">
                  {t("dailyChallengeSteadyRoutine")}
                </h3>
              </div>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {t("dailyChallengeConsistency")}
              </p>
              <Link
                to="/study-guides"
                className="mt-3 inline-flex text-sm font-semibold text-primary hover:underline"
              >
                {t("dailyChallengeStudyGuides")} <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </article>
          </section>
        </>
      ) : (
        <p className="mt-6 rounded-lg border border-border bg-card p-5 text-sm text-muted-foreground">
          {t("dailyChallengeUnavailable")}
        </p>
      )}

      <p className="mt-5 text-xs leading-5 text-muted-foreground">
        {t("dailyChallengeFeaturedNote")}
      </p>

      <div className="mt-8">
        <NativeCatalogueAd />
      </div>
    </div>
  );
}
