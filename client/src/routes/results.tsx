import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Capacitor } from "@capacitor/core";
import { Share } from "@capacitor/share";
import { Award, RotateCcw, Share2, Trophy } from "lucide-react";
import { ScoreRing } from "@/components/ScoreRing";
import { QuestionCard } from "@/components/QuestionCard";
import { NativeCatalogueAd } from "@/components/NativeCatalogueAd";
import { getCurrentUser, getLeaderboard, getLearnerSettings, saveLearnerSettings } from "@/lib/api";
import { loadAttempt, type StoredAttempt } from "@/lib/attempt-store";
import { countryFlag } from "@/lib/countries";
import { appLinksText, webAppUrl } from "@/lib/share-links";
import { certificateTierLabel, getCertificateTier } from "@/lib/certificate-awards";
import { shareResultCard } from "@/lib/result-card";
import { notifications } from "@/lib/notifications";

export const Route = createFileRoute("/results")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Your results - Quitech" },
      {
        name: "description",
        content: "Review your score, answer breakdown, explanations and certificate status.",
      },
      { property: "og:title", content: "Your results - Quitech" },
      {
        property: "og:description",
        content: "Review your score, explanations and certificate status on Quitech.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResultsPage,
});

function ResultsPage() {
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState<StoredAttempt | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sharingCard, setSharingCard] = useState(false);
  const importedAttemptKey = useRef("");

  useEffect(() => {
    setAttempt(loadAttempt());
    setLoaded(true);
  }, []);

  const { data: leaderboardData } = useQuery({
    queryKey: ["leaderboard", attempt?.quizId ?? "none", attempt?.challengeId ?? "global"],
    queryFn: () =>
      getLeaderboard(
        attempt
          ? {
              quizId: attempt.quizId,
              ...(attempt.challengeId ? { challengeId: attempt.challengeId } : {}),
            }
          : undefined,
      ),
    enabled: Boolean(attempt),
  });
  const accountQuery = useQuery({
    queryKey: ["auth", "me"],
    queryFn: () => getCurrentUser(),
    retry: false,
  });

  const topEntries = useMemo(
    () => (leaderboardData?.leaderboard ?? []).slice(0, 5),
    [leaderboardData],
  );

  useEffect(() => {
    if (loaded && !attempt) void navigate({ to: "/" });
  }, [loaded, attempt, navigate]);

  useEffect(() => {
    const userId = accountQuery.data?.user?.id;
    if (!attempt || !userId) return;
    const attemptKey = `${attempt.quizId}:${attempt.completedAt}`;
    if (importedAttemptKey.current === attemptKey) return;
    importedAttemptKey.current = attemptKey;
    const missedQuestions = attempt.questions
      .filter((question) => attempt.result.correctAnswers[question.id] !== true)
      .map((question) => ({
        quizId: attempt.quizId,
        quizTitle: attempt.quizTitle,
        questionId: question.id,
        text: question.text,
        options: question.options,
        correctOptionIndex: attempt.result.correctOptionIndices[question.id] ?? 0,
        explanation: attempt.result.explanations[question.id] ?? "",
        dueAt: new Date().toISOString(),
        intervalDays: 0,
        reviewCount: 0,
      }));
    if (missedQuestions.length === 0) return;

    void getLearnerSettings()
      .then(({ settings }) => {
        const merged = new Map(
          settings.reviewQueue.map((question) => [
            `${question.quizId}:${question.questionId}`,
            question,
          ]),
        );
        for (const question of missedQuestions) {
          merged.set(`${question.quizId}:${question.questionId}`, question);
        }
        const reviewQueue = [...merged.values()]
          .sort((left, right) => left.dueAt.localeCompare(right.dueAt))
          .slice(0, 100);
        return saveLearnerSettings({ weeklyGoal: settings.weeklyGoal, reviewQueue });
      })
      .then(() => undefined)
      .catch((failure: unknown) => {
        notifications.error("We couldn’t sync questions for revision", {
          description: failure instanceof Error ? failure.message : "Please check your connection.",
        });
      });
  }, [attempt, accountQuery.data?.user?.id]);

  if (!attempt) return null;

  const { result } = attempt;
  const certificate = result.certificate;
  const leaderboardBestPercentage = result.leaderboardBestPercentage ?? result.percentage;
  const leaderboardImproved = result.leaderboardImproved !== false;
  const shareUrl = webAppUrl(
    `/quizzes/${encodeURIComponent(attempt.quizId)}${
      attempt.challengeId ? `?challengeId=${attempt.challengeId}` : ""
    }`,
  );
  const certificateUrl = certificate ? webAppUrl(`/certificate/${certificate.code}`) : shareUrl;

  const share = async () => {
    const text = `I scored ${result.percentage}% on ${attempt.quizTitle} (${attempt.levelName}) on Quitech!\n\n${attempt.challengeId ? `Join my 10-question friend challenge: ${shareUrl}` : certificate ? `View the certificate: ${certificateUrl}` : `Try it yourself: ${shareUrl}`}\n\n${appLinksText()}`;
    try {
      if (Capacitor.isNativePlatform())
        await Share.share({
          title: "My Quitech result",
          text,
          url: attempt.challengeId ? shareUrl : certificateUrl,
        });
      else if (navigator.share)
        await navigator.share({
          title: "My Quitech result",
          text,
          url: attempt.challengeId ? shareUrl : certificateUrl,
        });
      else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch (failure) {
      if (failure instanceof DOMException && failure.name === "AbortError") return;
      notifications.error("We couldn’t share your result", {
        description: failure instanceof Error ? failure.message : "Please try copying it again.",
      });
    }
  };

  const shareCard = async () => {
    setSharingCard(true);
    try {
      const outcome = await shareResultCard({
        quizTitle: attempt.quizTitle,
        category: attempt.quizCategory,
        levelName: attempt.levelName,
        difficulty: attempt.quizDifficulty,
        percentage: result.percentage,
        score: result.score,
        maxScore: result.maxScore,
        shareUrl,
      });
      if (outcome === "downloaded") {
        notifications.success("Your score card is ready", {
          description: "The image was downloaded without including your name.",
        });
      }
    } catch (failure) {
      if (failure instanceof DOMException && failure.name === "AbortError") return;
      notifications.error("We couldn’t share your score card", {
        description:
          failure instanceof Error ? failure.message : "Please try again in a little while.",
      });
    } finally {
      setSharingCard(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="rounded-lg border border-border bg-card p-5 shadow-sm sm:p-8">
        <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {attempt.quizCategory} · {attempt.levelName} · {attempt.quizDifficulty}
            </p>
            <h1 className="mt-1 wrap-break-word text-2xl font-semibold tracking-tight text-card-foreground">
              {attempt.quizTitle}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Well done, {attempt.playerName}. You answered {result.score} of {result.maxScore}{" "}
              correctly in {Math.floor(attempt.timeSpentSeconds / 60)}m{" "}
              {attempt.timeSpentSeconds % 60}s.
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {result.leaderboardVisible === false
                ? "This result is private and was not added to the leaderboard."
                : leaderboardImproved
                  ? `Leaderboard best: rank #${result.leaderboardRank} of ${result.totalEntries} learners on this section.`
                  : `Your leaderboard best remains ${leaderboardBestPercentage}% at rank #${result.leaderboardRank} of ${result.totalEntries} learners.`}
            </p>
            {attempt.countryName && (
              <p className="mt-1 text-sm text-muted-foreground">
                {countryFlag(attempt.countryCode ?? "")} {attempt.countryName}
              </p>
            )}
          </div>
          <ScoreRing percentage={result.percentage} size="lg" label="Final score" />
        </div>

        <div className="mt-6 grid gap-2 sm:flex sm:flex-wrap">
          <Link
            to="/quizzes/$id"
            params={{ id: attempt.quizId }}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 sm:py-2"
          >
            <RotateCcw className="h-4 w-4" /> Retake quiz
          </Link>
          <button
            type="button"
            onClick={() => void share()}
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-input bg-background px-4 py-2.5 text-sm font-medium text-foreground hover:bg-accent sm:py-2"
          >
            <Share2 className="h-4 w-4" /> {copied ? "Copied!" : "Share result"}
          </button>
          <button
            type="button"
            disabled={sharingCard}
            onClick={() => void shareCard()}
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-input bg-background px-4 py-2.5 text-sm font-medium text-foreground hover:bg-accent disabled:opacity-50 sm:py-2"
          >
            <Share2 className="h-4 w-4" />
            {sharingCard ? "Preparing card…" : "Share score card"}
          </button>
          <Link
            to="/leaderboard"
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-input bg-background px-4 py-2.5 text-sm font-medium text-foreground hover:bg-accent sm:py-2"
          >
            <Trophy className="h-4 w-4" /> Leaderboard
          </Link>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          {result.leaderboardVisible !== false
            ? "Only your highest score is used on the leaderboard; fastest time breaks ties."
            : "You can choose to share future quiz results on the leaderboard when you start a section."}
        </p>
      </div>

      {certificate ? (
        <div
          className={`mt-6 rounded-lg border p-5 sm:p-6 ${
            getCertificateTier(certificate) === "platinum"
              ? "border-slate-400/60 bg-slate-300/10"
              : getCertificateTier(certificate) === "diamond"
                ? "border-sky-500/50 bg-sky-500/5"
                : getCertificateTier(certificate) === "gold"
                  ? "border-amber-500/50 bg-amber-500/5"
                  : "border-emerald-500/40 bg-emerald-500/5"
          }`}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <Award
              className={`h-6 w-6 shrink-0 ${
                getCertificateTier(certificate) === "platinum"
                  ? "text-slate-600 dark:text-slate-300"
                  : getCertificateTier(certificate) === "diamond"
                    ? "text-sky-700 dark:text-sky-300"
                    : getCertificateTier(certificate) === "gold"
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-emerald-600 dark:text-emerald-400"
              }`}
            />
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-foreground">
                {certificateTierLabel(getCertificateTier(certificate))} certificate earned
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {certificate.playerName}, you completed {certificate.maxScore} questions with{" "}
                {certificate.percentage}%. Your verification code is{" "}
                <span className="font-mono font-semibold text-foreground">{certificate.code}</span>.
              </p>
              <Link
                to="/certificate/$code"
                params={{ code: certificate.code }}
                className="mt-4 inline-flex w-full justify-center rounded-md bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 sm:w-auto sm:py-2"
              >
                View & print certificate
              </Link>
            </div>
          </div>
        </div>
      ) : (
        result.certificateMessage && (
          <div className="mt-6 rounded-lg border border-border bg-muted/40 p-5 text-sm text-muted-foreground">
            {result.certificateMessage}
          </div>
        )
      )}

      {topEntries.length > 0 && (
        <div className="mt-6 rounded-lg border border-border bg-card p-5 shadow-sm sm:p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            {attempt.challengeId ? "Friend challenge leaderboard" : "Top scores here"}
          </h2>
          <ol className="mt-3 space-y-2">
            {topEntries.map((entry, position) => (
              <li key={entry.id} className="flex items-start justify-between gap-3 text-sm">
                <span className="min-w-0 text-foreground">
                  <span className="font-medium">
                    {position + 1}. {entry.playerName}
                  </span>
                  {entry.countryName && (
                    <span className="mt-0.5 block text-xs text-muted-foreground sm:ml-2 sm:mt-0 sm:inline">
                      {countryFlag(entry.countryCode ?? "")} {entry.countryName}
                    </span>
                  )}
                </span>
                <span className="tabular-nums text-muted-foreground">{entry.percentage}%</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="mt-8">
        <NativeCatalogueAd />
      </div>

      <h2 className="mt-10 text-xl font-semibold tracking-tight text-foreground">Answer review</h2>
      <div className="mt-4 rounded-lg border border-border bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded bg-emerald-500" /> Correct
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded bg-destructive" /> Wrong
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded bg-muted" /> Skipped
          </span>
        </div>
        <div className="mt-3 grid max-h-72 grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] gap-1.5 overflow-y-auto pr-1">
          {attempt.questions.map((question, questionIndex) => {
            const answered = attempt.answers[question.id] !== undefined;
            const correct = result.correctAnswers[question.id];
            return (
              <a
                key={question.id}
                href={`#question-${questionIndex + 1}`}
                title={`Question ${questionIndex + 1}: ${!answered ? "skipped" : correct ? "correct" : "wrong"}`}
                className={`flex h-9 items-center justify-center rounded text-[11px] font-semibold tabular-nums ${
                  !answered
                    ? "bg-muted text-muted-foreground"
                    : correct
                      ? "bg-emerald-500 text-white"
                      : "bg-destructive text-destructive-foreground"
                }`}
              >
                {questionIndex + 1}
                <span className="sr-only">
                  {!answered ? "skipped" : correct ? "correct" : "wrong"}
                </span>
              </a>
            );
          })}
        </div>
      </div>

      <div className="mt-4 space-y-5">
        {attempt.questions.map((question, questionIndex) => (
          <div key={question.id} id={`question-${questionIndex + 1}`} className="scroll-mt-24">
            <QuestionCard
              question={{ id: question.id, text: question.text, options: question.options }}
              questionNumber={questionIndex + 1}
              totalQuestions={attempt.questions.length}
              selectedOption={attempt.answers[question.id] ?? null}
              onSelect={() => undefined}
              showFeedback
              isCorrect={result.correctAnswers[question.id]}
              correctOptionIndex={result.correctOptionIndices[question.id]}
              explanation={result.explanations[question.id]}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
