import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookOpenCheck, Check, Clock3, RotateCcw } from "lucide-react";
import { getCurrentUser, getLearnerSettings, saveLearnerSettings } from "@/lib/api";
import type { RevisionQuestion } from "@/lib/api";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/revision")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Revision queue - Quitech" },
      { name: "description", content: "Review questions you missed and build lasting recall." },
    ],
  }),
  component: RevisionPage,
});

const reviewIntervals = [1, 3, 7, 14, 30];

function RevisionPage() {
  const { t, i18n } = useTranslation();
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const accountQuery = useQuery({
    queryKey: ["auth", "me"],
    queryFn: () => getCurrentUser(),
    retry: false,
  });
  const settingsQuery = useQuery({
    queryKey: ["learner-settings"],
    queryFn: () => getLearnerSettings(),
    enabled: Boolean(accountQuery.data?.user),
  });

  const settings = settingsQuery.data?.settings;
  const now = Date.now();
  const dueItems = (settings?.reviewQueue ?? []).filter(
    (item) => new Date(item.dueAt).getTime() <= now,
  );
  const question = dueItems[0] ?? null;

  const scheduleReview = async () => {
    if (!settings || !question || selected === null || saving) return;
    setSaving(true);
    setSaveError(null);
    const correct = selected === question.correctOptionIndex;
    const nextReviewCount = correct ? question.reviewCount + 1 : 0;
    const intervalDays = correct
      ? reviewIntervals[Math.min(nextReviewCount - 1, reviewIntervals.length - 1)]!
      : 1;
    const updatedQuestion: RevisionQuestion = {
      ...question,
      reviewCount: nextReviewCount,
      intervalDays,
      dueAt: new Date(Date.now() + intervalDays * 24 * 60 * 60 * 1000).toISOString(),
    };
    const reviewQueue = settings.reviewQueue.map((item) =>
      item.quizId === question.quizId && item.questionId === question.questionId
        ? updatedQuestion
        : item,
    );
    try {
      await saveLearnerSettings({ weeklyGoal: settings.weeklyGoal, reviewQueue });
      await settingsQuery.refetch();
      setSelected(null);
      setChecked(false);
    } catch (failure) {
      setSaveError(failure instanceof Error ? failure.message : t("tryAgainSoon"));
    } finally {
      setSaving(false);
    }
  };

  if (accountQuery.isLoading) {
    return (
      <p className="mx-auto max-w-3xl px-4 py-12 text-muted-foreground">
        {t("loadingYourAccount")}
      </p>
    );
  }

  if (!accountQuery.data?.user) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-semibold text-foreground">{t("revisionQueue")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("signInToReview")}</p>
        <Link
          to="/auth"
          className="mt-5 inline-flex rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground"
        >
          {t("signInToSyncRevision")}
        </Link>
      </main>
    );
  }

  if (settingsQuery.isLoading) {
    return (
      <p className="mx-auto max-w-3xl px-4 py-12 text-muted-foreground">
        {t("loadingYourReviews")}
      </p>
    );
  }

  if (settingsQuery.isError || !settings) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-semibold text-foreground">{t("revisionQueue")}</h1>
        <p className="mt-2 text-sm text-destructive">{t("revisionLoadError")}</p>
        <button
          type="button"
          onClick={() => void settingsQuery.refetch()}
          className="mt-4 rounded-md border border-input px-4 py-2 text-sm"
        >
          {t("tryAgain")}
        </button>
      </main>
    );
  }

  if (!question) {
    const nextItem = settings.reviewQueue
      .slice()
      .sort((left, right) => left.dueAt.localeCompare(right.dueAt))[0];
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <BookOpenCheck className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-semibold text-foreground">{t("revisionQueue")}</h1>
        </div>
        <div className="mt-6 rounded-lg border border-border bg-card p-6">
          {nextItem ? (
            <>
              <Clock3 className="h-5 w-5 text-primary" />
              <p className="mt-3 font-medium text-foreground">{t("caughtUpForNow")}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("nextReviewDue", {
                  date: new Date(nextItem.dueAt).toLocaleString(i18n.resolvedLanguage ?? "en"),
                })}
              </p>
            </>
          ) : (
            <>
              <p className="font-medium text-foreground">{t("queueClear")}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t("missedQuestionsAdded")}</p>
            </>
          )}
          <Link
            to="/"
            className="mt-5 inline-flex text-sm font-medium text-primary hover:underline"
          >
            {t("browseQuizzes")}
          </Link>
        </div>
      </main>
    );
  }

  const answerIsCorrect = selected === question.correctOptionIndex;

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="flex items-center gap-3">
        <BookOpenCheck className="h-6 w-6 text-primary" />
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {dueItems.length === 1
              ? t("dueReviewOne")
              : t("dueReviewMany", { count: dueItems.length })}
          </p>
          <h1 className="text-2xl font-semibold text-foreground">{t("revisionQueue")}</h1>
        </div>
      </div>
      <section className="mt-6 rounded-lg border border-border bg-card p-5 shadow-sm sm:p-7">
        <p className="text-xs font-medium text-primary">
          {question.quizTitle} ·{" "}
          {question.intervalDays
            ? t("reviewNumber", { number: question.reviewCount + 1 })
            : t("newReview")}
        </p>
        <h2 className="mt-3 text-lg font-semibold leading-7 text-foreground">{question.text}</h2>
        <div className="mt-5 grid gap-2">
          {question.options.map((option, index) => {
            const isSelected = selected === index;
            const isAnswer = checked && question.correctOptionIndex === index;
            const isWrong = checked && isSelected && !answerIsCorrect;
            return (
              <button
                key={`${question.questionId}-${index}`}
                type="button"
                disabled={checked}
                onClick={() => setSelected(index)}
                className={`rounded-md border px-4 py-3 text-left text-sm ${
                  isAnswer
                    ? "border-emerald-500 bg-emerald-500/10 text-foreground"
                    : isWrong
                      ? "border-destructive bg-destructive/5 text-foreground"
                      : isSelected
                        ? "border-primary bg-primary/5 text-foreground"
                        : "border-border bg-background text-foreground hover:border-primary/40"
                }`}
              >
                <span className="flex items-center justify-between gap-3">
                  {option}
                  {isAnswer && <Check className="h-4 w-4 text-emerald-600" />}
                </span>
              </button>
            );
          })}
        </div>
        {checked && (
          <p className="mt-4 rounded-md bg-muted/50 p-3 text-sm text-muted-foreground">
            {question.explanation ||
              (answerIsCorrect ? t("correctAnswerFeedback") : t("reviewCorrectAnswer"))}
          </p>
        )}
        {saveError && (
          <p className="mt-3 text-sm text-destructive" role="alert">
            {t("couldntSaveReview")} {saveError}
          </p>
        )}
        {checked ? (
          <button
            type="button"
            disabled={saving}
            onClick={() => void scheduleReview()}
            className="mt-5 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            {saving ? t("saving") : t("scheduleNextReview")}
          </button>
        ) : (
          <button
            type="button"
            disabled={selected === null}
            onClick={() => setChecked(true)}
            className="mt-5 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            {t("checkAnswer")}
          </button>
        )}
      </section>
    </main>
  );
}
