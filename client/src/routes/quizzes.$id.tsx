import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Capacitor } from "@capacitor/core";
import { Share } from "@capacitor/share";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  Copy,
  Flag,
  Loader2,
  ShieldCheck,
  Users,
} from "lucide-react";
import { CountrySelect } from "@/components/CountrySelect";
import {
  createFeedback,
  deleteAccountProgress,
  getAccountProgress,
  getCurrentUser,
  getLeaderboard,
  getQuiz,
  saveAccountProgress,
  submitAnswers,
} from "@/lib/api";
import { QuestionCard } from "@/components/QuestionCard";
import { Timer } from "@/components/Timer";
import {
  clearProgress,
  getVisitorId,
  loadProgress,
  loadPlayerCountry,
  loadPlayerName,
  queuePendingSubmission,
  saveAttempt,
  isBookmarked,
  toggleBookmark,
  savePlayerCountry,
  savePlayerName,
  saveProgress,
  type PlayerCountry,
  type SavedProgress,
  type PendingSubmission,
  type StoredAttempt,
} from "@/lib/attempt-store";
import { recordDailyChallengeCompletion } from "@/lib/daily-challenge-progress";
import { findCountryByIso, type CountryDialCode } from "@/lib/countries";
import { cn } from "@/lib/utils";
import {
  maybeShowNativeQuizInterstitial,
  prepareNativeQuizInterstitial,
} from "@/lib/native-services";
import { notifications } from "@/lib/notifications";
import { webAppUrl } from "@/lib/share-links";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import i18n from "@/lib/i18n";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/quizzes/$id")({
  validateSearch: (search: Record<string, unknown>) => ({
    ...(typeof search["challengeId"] === "string" ? { challengeId: search["challengeId"] } : {}),
    ...(typeof search["challengeQuestionCount"] === "string"
      ? { challengeQuestionCount: search["challengeQuestionCount"] }
      : {}),
    ...(typeof search["dailyChallengeDate"] === "string"
      ? { dailyChallengeDate: search["dailyChallengeDate"] }
      : {}),
  }),
  head: ({ params }) => ({
    meta: [
      { title: i18n.t("quizFlowMetaTitle") },
      {
        name: "description",
        content: i18n.t("quizFlowMetaDescription"),
      },
      { property: "og:title", content: i18n.t("quizFlowMetaTitle") },
      {
        property: "og:description",
        content: i18n.t("quizFlowMetaDescription"),
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `https://quitech.online/quizzes/${params.id}` },
      { property: "og:image", content: "https://quitech.online/logo.png" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `https://quitech.online/quizzes/${params.id}` }],
  }),
  component: QuizPage,
});

type Mode = 10 | 25 | 50 | 100 | 200 | "full";

const questionIssueOptions = [
  "quizFlowIssueCorrectAnswer",
  "quizFlowIssueUnclearQuestion",
  "quizFlowIssueSpelling",
  "quizFlowIssueOutdated",
  "quizFlowIssueDuplicate",
  "quizFlowIssueOther",
] as const;

function storedCountryToOption(country: PlayerCountry | null): CountryDialCode | null {
  if (!country) return null;
  return findCountryByIso(country.iso) ?? { iso: country.iso, name: country.name, dialCode: "" };
}

function challengeQuestionCountFromLocation(): number {
  if (typeof window === "undefined") return 10;
  const candidate = Number(new URLSearchParams(window.location.search).get("challengeQuestionCount"));
  return [10, 25, 50, 100, 200, 500].includes(candidate) ? candidate : 10;
}

function progressAnswerCount(progress: SavedProgress): number {
  return Object.keys(progress.answers).length;
}

function chooseBestProgress(
  local: SavedProgress | null,
  remote: SavedProgress | null,
): SavedProgress | null {
  if (!local) return remote;
  if (!remote) return local;
  const localCount = progressAnswerCount(local);
  const remoteCount = progressAnswerCount(remote);
  if (remoteCount !== localCount) return remoteCount > localCount ? remote : local;
  return remote.savedAt > local.savedAt ? remote : local;
}

function progressSaveKey(progress: SavedProgress): string {
  const answerKey = Object.entries(progress.answers)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([questionId, answer]) => `${questionId}:${answer}`)
    .join(",");
  return [
    progress.quizId,
    progress.challengeId ?? "",
    progress.mode,
    progress.seed,
    progress.currentIndex,
    progress.flagged.join(","),
    answerKey,
  ].join("|");
}

function isRetryableSubmissionFailure(failure: unknown): boolean {
  return failure instanceof TypeError || /fetch|network|offline/i.test(String(failure));
}

function createChallengeId(): string {
  const secureCrypto = globalThis.crypto;
  if (!secureCrypto?.getRandomValues) {
    throw new Error("Secure random number generation is unavailable.");
  }
  if (typeof secureCrypto.randomUUID === "function") return secureCrypto.randomUUID();
  const bytes = secureCrypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const value = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${value.slice(0, 8)}-${value.slice(8, 12)}-${value.slice(12, 16)}-${value.slice(16, 20)}-${value.slice(20)}`;
}

function validateChallengeId(candidate: string | undefined): string | undefined {
  return candidate &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(candidate)
    ? candidate
    : undefined;
}

function challengeIdFromLocation(): string | undefined {
  if (typeof window === "undefined") return undefined;
  return validateChallengeId(
    new URLSearchParams(window.location.search).get("challengeId") ?? undefined,
  );
}

function QuizPage() {
  const { id } = Route.useParams();
  const { dailyChallengeDate } = Route.useSearch();
  const navigate = useNavigate();
  const { t, i18n: translationInstance } = useTranslation();

  const [challengeId, setChallengeId] = useState<string | undefined>(challengeIdFromLocation);
  const [challengeQuestionCount, setChallengeQuestionCount] = useState(
    challengeQuestionCountFromLocation,
  );
  const [started, setStarted] = useState(false);
  const [playerName, setPlayerName] = useState("");
  const [attemptCountry, setAttemptCountry] = useState<CountryDialCode | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [mode, setMode] = useState<Mode>(10);
  const [seed, setSeed] = useState("start");
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [reportedQuestions, setReportedQuestions] = useState<string[]>([]);
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [questionIssue, setQuestionIssue] = useState<(typeof questionIssueOptions)[number]>(
    questionIssueOptions[0],
  );
  const [questionIssueDetails, setQuestionIssueDetails] = useState("");
  const [sendingQuestionReport, setSendingQuestionReport] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [certificatePromptMode, setCertificatePromptMode] = useState<Mode | null>(null);
  const [pauseDialogOpen, setPauseDialogOpen] = useState(false);
  const startedAt = useRef<number>(0);
  const lastAccountSaveAt = useRef(0);
  const lastAccountSaveKey = useRef("");
  const [resumeState, setResume] = useState<SavedProgress | null>(null);
  const [challengeCopied, setChallengeCopied] = useState(false);
  const activeChallengeId = challengeId ?? resumeState?.challengeId;
  const challengeLeaderboardQuery = useQuery({
    queryKey: ["challenge-leaderboard", id, activeChallengeId],
    queryFn: () =>
      activeChallengeId
        ? getLeaderboard({ quizId: id, challengeId: activeChallengeId })
        : Promise.resolve({ leaderboard: [] }),
    enabled: Boolean(activeChallengeId),
    staleTime: 30_000,
  });

  useEffect(() => {
    document.title = t("quizFlowMetaTitle");
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", t("quizFlowMetaDescription"));
    document
      .querySelector('meta[property="og:title"]')
      ?.setAttribute("content", t("quizFlowMetaTitle"));
    document
      .querySelector('meta[property="og:description"]')
      ?.setAttribute("content", t("quizFlowMetaDescription"));
  }, [t, translationInstance.language]);

  const { data: accountData, isLoading: accountLoading } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: () => getCurrentUser(),
    retry: false,
  });
  const account = accountData?.user ?? null;

  useEffect(() => {
    setPlayerName(loadPlayerName());
    setAttemptCountry(storedCountryToOption(loadPlayerCountry()));
    setProfileLoaded(true);
  }, []);

  useEffect(() => {
    if (!profileLoaded || playerName.trim() || !account?.displayName) return;
    setPlayerName(account.displayName);
  }, [account?.displayName, playerName, profileLoaded]);

  const limit = mode === "full" ? undefined : mode;
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["quiz", id, String(mode), seed],
    queryFn: () => getQuiz(id, limit, seed),
    enabled: started,
  });

  const quiz = data?.quiz;
  const { data: setupData, isError: setupError } = useQuery({
    queryKey: ["quiz-setup", id],
    queryFn: () => getQuiz(id, 10, "setup"),
    enabled: !started,
    staleTime: 60_000,
  });
  const setupQuestionCount = setupData?.quiz.totalQuestionsInSection;
  const certificateReady = [100, 200, 500].includes(setupQuestionCount ?? 0);
  const isCertificateMode = (selectedMode: Mode) =>
    selectedMode === 100 || selectedMode === 200 || (selectedMode === "full" && certificateReady);
  const questions = useMemo(() => quiz?.questions ?? [], [quiz]);
  const current = questions[index];
  const answeredCount = Object.keys(answers).length;

  useEffect(() => {
    setBookmarked(isBookmarked(id));
  }, [id]);

  useEffect(() => {
    if (!started || !quiz) return;
    void prepareNativeQuizInterstitial();
  }, [quiz, started]);

  const handleSubmit = useCallback(async () => {
    if (!quiz || submitting) return;
    setSubmitting(true);
    const timeSpentSeconds = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
    const submissionPayload = {
      quizId: quiz.id,
      playerName,
      visitorId: getVisitorId(),
      countryCode: attemptCountry?.iso ?? null,
      countryName: attemptCountry?.name ?? null,
      questionIds: questions.map((question) => question.id),
      ...(activeChallengeId ? { challengeId: activeChallengeId } : {}),
      answers,
      timeSpentSeconds,
    };
    const pendingAttempt: Omit<StoredAttempt, "result"> = {
      visitorId: submissionPayload.visitorId,
      ...(activeChallengeId ? { challengeId: activeChallengeId } : {}),
      quizId: quiz.id,
      quizTitle: quiz.title,
      quizDescription: quiz.description,
      quizCategory: quiz.category,
      quizDifficulty: quiz.difficulty,
      levelName: quiz.levelName,
      countryCode: attemptCountry?.iso ?? null,
      countryName: attemptCountry?.name ?? null,
      timeLimitSeconds: quiz.timeLimitSeconds,
      playerName: playerName.trim() || t("quizFlowAnonymousName"),
      answers,
      timeSpentSeconds,
      questions: questions.map((question) => ({
        id: question.id,
        text: question.text,
        options: question.options,
      })),
      completedAt: new Date().toISOString(),
    };
    try {
      const { result } = await submitAnswers(submissionPayload);
      const savedPlayerName = result.playerName || playerName.trim() || t("quizFlowAnonymousName");
      saveAttempt({
        quizId: quiz.id,
        quizTitle: quiz.title,
        quizDescription: quiz.description,
        quizCategory: quiz.category,
        quizDifficulty: quiz.difficulty,
        levelName: quiz.levelName,
        ...(activeChallengeId ? { challengeId: activeChallengeId } : {}),
        countryCode: result.countryCode ?? attemptCountry?.iso ?? null,
        countryName: result.countryName ?? attemptCountry?.name ?? null,
        timeLimitSeconds: quiz.timeLimitSeconds,
        playerName: savedPlayerName,
        answers,
        timeSpentSeconds,
        result,
        questions: questions.map((question) => ({
          id: question.id,
          text: question.text,
          options: question.options,
        })),
        completedAt: new Date().toISOString(),
      });
      if (
        dailyChallengeDate === new Date().toISOString().slice(0, 10) &&
        !recordDailyChallengeCompletion(dailyChallengeDate)
      ) {
        notifications.error(t("dailyChallengeProgressSaveFailed"));
      }
      clearProgress(quiz.id, activeChallengeId);
      notifications.success(t("quizFlowAllDone"), {
        description: t("quizFlowResultReady", { percentage: result.percentage }),
      });
      if (account?.id) {
        await deleteAccountProgress(quiz.id, activeChallengeId).catch(() => undefined);
      }

      await maybeShowNativeQuizInterstitial();
      void navigate({ to: "/results" });
    } catch (submitFailure) {
      if (isRetryableSubmissionFailure(submitFailure)) {
        const pending: PendingSubmission = {
          id: `${quiz.id}-${pendingAttempt.completedAt}`,
          payload: submissionPayload,
          attempt: pendingAttempt,
        };
        queuePendingSubmission(pending);
        notifications.success(t("quizFlowResultSavedOffline"), {
          description: t("quizFlowWillSendWhenOnline"),
        });
      }
      notifications.error(t("quizFlowSendAnswersFailed"), {
        description: `${t("quizFlowConnectionRetry")} ${t("quizFlowProgressStillSaved")}`,
      });
      setSubmitting(false);
    }
  }, [
    quiz,
    submitting,
    playerName,
    attemptCountry,
    answers,
    questions,
    activeChallengeId,
    dailyChallengeDate,
    account?.id,
    navigate,
    t,
  ]);

  const openQuestionReport = () => {
    if (!current || reportedQuestions.includes(current.id)) return;
    setQuestionIssue(questionIssueOptions[0]);
    setQuestionIssueDetails("");
    setReportDialogOpen(true);
  };

  const handleReportQuestion = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!quiz || !current || reportedQuestions.includes(current.id)) return;
    if (questionIssue === "quizFlowIssueOther" && questionIssueDetails.trim().length < 10) {
      notifications.error(t("quizFlowDescribeIssue"), {
        description: t("quizFlowIssueDetailsMinimum"),
      });
      return;
    }
    setSendingQuestionReport(true);
    try {
      const contact = account?.email ?? account?.phoneE164;
      await createFeedback({
        type: "bug",
        message: [
          "Question report",
          `Quiz: ${quiz.title} (${quiz.id})`,
          `Question ID: ${current.id}`,
          `Question: ${current.text}`,
          `Reported issue: ${t(questionIssue)}`,
          questionIssueDetails.trim() ? `Learner details: ${questionIssueDetails.trim()}` : "",
        ]
          .filter(Boolean)
          .join("\n"),
        ...(contact ? { contact } : {}),
      });
      setReportedQuestions((previous) => [...previous, current.id]);
      setReportDialogOpen(false);
      notifications.success(t("quizFlowReportThanks"), {
        description: t("quizFlowReportThanksDescription"),
      });
    } catch {
      notifications.error(t("quizFlowReportFailed"), {
        description: t("quizFlowTryAgainSoon"),
      });
    } finally {
      setSendingQuestionReport(false);
    }
  };

  const saveCurrentProgress = useCallback(async () => {
    if (!quiz) return;
    const snapshot: SavedProgress = {
      quizId: quiz.id,
      ...(activeChallengeId ? { challengeId: activeChallengeId } : {}),
      mode,
      seed,
      answers,
      flagged,
      currentIndex: index,
      elapsedSeconds: elapsed,
      savedAt: new Date().toISOString(),
    };
    saveProgress(snapshot);
    if (account?.id) await saveAccountProgress(snapshot);
  }, [quiz, mode, seed, answers, flagged, index, elapsed, account?.id, activeChallengeId]);

  const handleSaveAndLeave = async () => {
    try {
      await saveCurrentProgress();
      notifications.success(t("quizFlowProgressSaved"), {
        description: t("quizFlowProgressSavedDescription"),
      });
      if (window.history.length > 1) window.history.back();
      else void navigate({ to: "/" });
    } catch {
      notifications.error(t("quizFlowSaveProgressFailed"), {
        description: t("quizFlowConnectionRetry"),
      });
    }
  };

  // Persist in-progress state locally on every change.
  useEffect(() => {
    if (!started || !quiz) return;
    const snapshot: SavedProgress = {
      quizId: quiz.id,
      ...(activeChallengeId ? { challengeId: activeChallengeId } : {}),
      mode,
      seed,
      answers,
      flagged,
      currentIndex: index,
      elapsedSeconds: elapsed,
      savedAt: new Date().toISOString(),
    };
    saveProgress(snapshot);
    if (!account?.id) return;
    const now = Date.now();
    const saveKey = progressSaveKey(snapshot);
    const meaningfulChange = saveKey !== lastAccountSaveKey.current;
    if (!meaningfulChange && now - lastAccountSaveAt.current < 15000) return;
    lastAccountSaveAt.current = now;
    lastAccountSaveKey.current = saveKey;
    void saveAccountProgress(snapshot).catch(() => undefined);
  }, [started, quiz, mode, seed, answers, flagged, index, elapsed, account?.id, activeChallengeId]);

  useEffect(() => {
    if (!started) return;
    const syncElapsed = () => {
      setElapsed(Math.max(0, Math.floor((Date.now() - startedAt.current) / 1000)));
    };
    syncElapsed();
    const tick = window.setInterval(syncElapsed, 1000);
    return () => clearInterval(tick);
  }, [seed, started]);

  // Look for a resumable attempt locally and in the signed-in account.
  useEffect(() => {
    let active = true;
    const local = loadProgress(id, challengeId);
    setResume(local);
    if (!account?.id) {
      return () => {
        active = false;
      };
    }

    void getAccountProgress(id, challengeId)
      .then(({ progress }) => {
        if (!active) return;
        const best = chooseBestProgress(local, progress);
        if (best) saveProgress(best);
        setResume(best);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [account?.id, id, challengeId]);

  const beginQuiz = (selectedMode: Mode) => {
    if (isCertificateMode(selectedMode) && !account?.id) {
      setCertificatePromptMode(selectedMode);
      return;
    }
    setCertificatePromptMode(null);
    const savedName = playerName.trim() || account?.displayName || t("quizFlowAnonymousName");
    setMode(activeChallengeId ? (challengeQuestionCount as Mode) : selectedMode);
    setSeed(activeChallengeId ?? Date.now().toString(36));
    setAnswers({});
    setFlagged([]);
    setIndex(0);
    setElapsed(0);
    startedAt.current = Date.now();
    setPlayerName(savedName);
    savePlayerName(savedName);
    savePlayerCountry(
      attemptCountry ? { iso: attemptCountry.iso, name: attemptCountry.name } : null,
    );
    setStarted(true);
  };

  const resumeSaved = () => {
    if (!resumeState) return;
    const savedMode = resumeState.mode as Mode;
    if (isCertificateMode(savedMode) && !account?.id) {
      setCertificatePromptMode(savedMode);
      return;
    }
    setCertificatePromptMode(null);
    setMode(savedMode);
    setSeed(resumeState.seed);
    setAnswers(resumeState.answers);
    setFlagged(resumeState.flagged);
    setIndex(resumeState.currentIndex);
    setElapsed(resumeState.elapsedSeconds);
    startedAt.current = Date.now() - resumeState.elapsedSeconds * 1000;
    setStarted(true);
  };

  const savedProgress = resumeState;
  const availableQuizModes: { value: Mode; titleKey: string; copyKey: string }[] = [
    {
      value: 10,
      titleKey: "quizFlowQuickPractice",
      copyKey: "quizFlowQuickPracticeCopy",
    },
    {
      value: 25,
      titleKey: "quizFlowFocusedPractice",
      copyKey: "quizFlowFocusedPracticeCopy",
    },
    {
      value: 50,
      titleKey: "quizFlowExtendedPractice",
      copyKey: "quizFlowExtendedPracticeCopy",
    },
    ...(setupQuestionCount && setupQuestionCount >= 100
      ? [
          {
            value: 100 as const,
            titleKey: "quizFlowGoldQuiz",
            copyKey: "quizFlowGoldQuizCopy",
          },
        ]
      : []),
    ...(setupQuestionCount && setupQuestionCount >= 200
      ? [
          {
            value: 200 as const,
            titleKey: "quizFlowPlatinumQuiz",
            copyKey: "quizFlowPlatinumQuizCopy",
          },
        ]
      : []),
    {
      value: "full",
      titleKey: setupQuestionCount === 500 ? "quizFlowFullSectionDiamond" : "quizFlowFullSection",
      copyKey:
        setupQuestionCount === 500
          ? "quizFlowFullSectionDiamondCopy"
          : setupQuestionCount === 200
            ? "quizFlowFullSectionPlatinumCopy"
            : setupQuestionCount === 100
              ? "quizFlowFullSectionGoldCopy"
              : setupQuestionCount
                ? "quizFlowAllQuestionsCount"
                : "quizFlowAllQuestionsPractice",
    },
  ];
  const quizModes = activeChallengeId
    ? availableQuizModes.filter(
        (option) =>
          option.value === challengeQuestionCount ||
          (challengeQuestionCount === 500 && option.value === "full"),
      )
    : availableQuizModes;

  const createChallenge = () => {
    try {
      const newChallengeId = createChallengeId();
      const url = new URL(window.location.href);
      url.searchParams.set("challengeId", newChallengeId);
      url.searchParams.set("challengeQuestionCount", String(challengeQuestionCount));
      window.history.replaceState(window.history.state, "", url);
      setChallengeId(newChallengeId);
    } catch (failure) {
      notifications.error(t("quizFlowCreateChallengeFailed"), {
        description: t("quizFlowTryAgain"),
      });
    }
  };

  const shareChallengeLink = async () => {
    if (!activeChallengeId) return;
    const link = webAppUrl(
      `/quizzes/${encodeURIComponent(id)}?challengeId=${activeChallengeId}&challengeQuestionCount=${challengeQuestionCount}`,
    );
    try {
      if (Capacitor.isNativePlatform()) {
        await Share.share({
          title: t("quizFlowChallengeShareTitle"),
          text: t("quizFlowChallengeShareText", { count: challengeQuestionCount }),
          url: link,
          dialogTitle: t("quizFlowChallengeShareDialog"),
        });
      } else if (navigator.share) {
        await navigator.share({
          title: t("quizFlowChallengeShareTitle"),
          text: t("quizFlowChallengeShareText", { count: challengeQuestionCount }),
          url: link,
        });
      } else {
        await navigator.clipboard.writeText(link);
        setChallengeCopied(true);
        window.setTimeout(() => setChallengeCopied(false), 2000);
      }
    } catch (failure) {
      if (failure instanceof DOMException && failure.name === "AbortError") return;
      notifications.error(t("quizFlowChallengeShareFailed"), {
        description: t("quizFlowCopyAgain"),
      });
    }
  };

  if (!started) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> {t("quizFlowAllSections")}
        </Link>

        <div className="mt-6 rounded-lg border border-border bg-card p-5 shadow-sm sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight text-card-foreground">
            {t("quizFlowSetupTitle")}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">{t("quizFlowSetupIntro")}</p>

          <label htmlFor="player-name" className="mt-6 block text-sm font-medium text-foreground">
            {t("quizFlowYourName")}
          </label>
          <input
            id="player-name"
            value={playerName}
            maxLength={50}
            onChange={(event) => setPlayerName(event.target.value)}
            placeholder={t("quizFlowNamePlaceholder")}
            className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />

          <div className="mt-5">
            <div className="rounded-lg border border-border bg-secondary/40 p-4">
              <div className="flex gap-3">
                <Flag className="mt-1 h-4 w-4 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <CountrySelect
                    id="attempt-country"
                    label={t("quizFlowCountryOptional")}
                    value={attemptCountry}
                    onChange={setAttemptCountry}
                    placeholder={t("quizFlowCountryPlaceholder")}
                    allowEmpty
                  />
                  <p className="mt-2 text-xs leading-5 text-muted-foreground">
                    {t("quizFlowCountryVisibility")}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <p className="mt-6 text-sm font-medium text-foreground">{t("quizFlowChooseMode")}</p>
          {activeChallengeId ? (
            <section className="mt-4 rounded-lg border border-primary/30 bg-primary/5 p-4">
              <div className="flex items-start gap-3">
                <Users className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    {t("quizFlowFriendChallenge")}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t("quizFlowChallengeDescription")}
                  </p>
                  {challengeLeaderboardQuery.isError ? (
                    <p role="alert" className="mt-3 text-sm text-destructive">
                      {t("quizFlowLoadFailureDescription")}
                    </p>
                  ) : challengeLeaderboardQuery.data?.leaderboard.length ? (
                    <ol
                      aria-label={t("quizFlowFriendChallenge")}
                      className="mt-3 grid gap-2 sm:grid-cols-2"
                    >
                      {challengeLeaderboardQuery.data.leaderboard.slice(0, 6).map((entry) => (
                        <li
                          key={entry.id}
                          className="flex items-center justify-between gap-3 rounded-md border border-border bg-background px-3 py-2 text-sm"
                        >
                          <span className="truncate font-medium text-foreground">
                            {entry.playerName}
                          </span>
                          <span className="shrink-0 text-muted-foreground">
                            {entry.percentage}%
                          </span>
                        </li>
                      ))}
                    </ol>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => void shareChallengeLink()}
                    className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
                  >
                    <Copy className="h-4 w-4" />
                    {challengeCopied ? t("quizFlowChallengeCopied") : t("quizFlowShareInvite")}
                  </button>
                </div>
              </div>
            </section>
          ) : (
            <div className="mt-4 flex flex-col gap-3 rounded-lg border border-primary/30 p-4 sm:flex-row sm:items-end">
              <label className="flex-1 text-sm font-medium text-foreground">
                {t("quizFlowChallengeQuestionCount")}
                <select
                  value={challengeQuestionCount}
                  onChange={(event) => setChallengeQuestionCount(Number(event.target.value))}
                  className="mt-2 block w-full rounded-md border border-input bg-background px-3 py-2 text-foreground"
                >
                  {[10, 25, 50, 100, 200, 500].map((count) => (
                    <option key={count} value={count}>
                      {count} {t("questions")}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={createChallenge}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-primary/30 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/5"
              >
                <Users className="h-4 w-4" />
                {t("quizFlowCreateChallenge")}
              </button>
            </div>
          )}
          <div className="mt-3 grid gap-3">
            {quizModes.map((option) => (
              <button
                key={String(option.value)}
                type="button"
                disabled={
                  !playerName.trim() ||
                  (accountLoading && isCertificateMode(option.value)) ||
                  (option.value === "full" && !setupData)
                }
                onClick={() => beginQuiz(option.value)}
                className="flex min-h-20 items-start justify-between gap-4 rounded-lg border border-border bg-background p-4 text-left transition-colors hover:border-primary/50 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">
                    {t(option.titleKey)}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {t(option.copyKey, { count: setupQuestionCount ?? 0 })}
                  </span>
                </span>
                {option.value === 100 ||
                option.value === 200 ||
                (option.value === "full" && certificateReady) ? (
                  <Award className="h-5 w-5 shrink-0 text-primary" />
                ) : (
                  <ArrowRight className="h-5 w-5 shrink-0 text-muted-foreground" />
                )}
              </button>
            ))}
          </div>

          {accountLoading && (
            <p className="mt-3 text-xs text-muted-foreground" role="status">
              {t("quizFlowCheckingAccount")}
            </p>
          )}

          {!setupData && (
            <p className="mt-3 text-xs text-muted-foreground" role="status">
              {setupError ? t("quizFlowSetupLoadError") : t("quizFlowSetupLoading")}
            </p>
          )}

          {certificatePromptMode !== null && !account?.id && (
            <section
              className="mt-5 rounded-lg border border-primary/30 bg-primary/5 p-4"
              aria-live="polite"
            >
              <h2 className="text-sm font-semibold text-foreground">
                {t("quizFlowCertificatePromptTitle")}
              </h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                {t("quizFlowCertificatePrompt", {
                  count:
                    certificatePromptMode === "full"
                      ? (setupQuestionCount ?? 0)
                      : certificatePromptMode,
                })}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Link
                  to="/auth"
                  search={
                    {
                      mode: "signup",
                      next: `/quizzes/${encodeURIComponent(id)}`,
                    } as never
                  }
                  className="inline-flex min-h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                  {t("quizFlowCreateAccount")}
                </Link>
                <Link
                  to="/auth"
                  search={{ next: `/quizzes/${encodeURIComponent(id)}` } as never}
                  className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  {t("quizFlowAlreadyHaveAccount")}
                </Link>
                <button
                  type="button"
                  onClick={() => setCertificatePromptMode(null)}
                  className="text-sm text-muted-foreground underline-offset-4 hover:underline"
                >
                  {t("quizFlowMaybeLater")}
                </button>
              </div>
            </section>
          )}

          {savedProgress && !challengeId && (
            <div className="mt-4 rounded-lg border border-primary/40 bg-primary/5 p-4">
              <p className="text-sm font-medium text-primary">
                {t("quizFlowUnfinishedAttempt", {
                  count: Object.keys(savedProgress.answers).length,
                  date: new Date(savedProgress.savedAt).toLocaleString(
                    translationInstance.resolvedLanguage ?? "en",
                  ),
                })}
              </p>
              <button
                type="button"
                onClick={resumeSaved}
                className="mt-3 w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                {t("quizFlowResume")}
              </button>
            </div>
          )}

          {!playerName.trim() && (
            <p className="mt-4 text-xs text-muted-foreground">{t("quizFlowEnterName")}</p>
          )}
        </div>
      </div>
    );
  }

  if (isLoading || !quiz) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          {t("quizFlowLoadingQuestions")}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <p className="font-medium text-foreground">{t("quizFlowLoadFailureTitle")}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t("quizFlowLoadFailureDescription")}</p>
        <button
          onClick={() => void refetch()}
          className="mt-4 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          {t("quizFlowTryAgain")}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {quiz.levelName}
          </p>
          <h1 className="mt-1 wrap-break-word text-2xl font-semibold tracking-tight text-foreground">
            {quiz.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("quizFlowAnsweredCount", { answered: answeredCount, total: questions.length })}
            {quiz.certificateEligible ? t("quizFlowCertificateEligible") : t("quizFlowPracticeRun")}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">{t("quizFlowQuestionGuidance")}</p>
          <button
            type="button"
            onClick={() => setBookmarked(toggleBookmark(id))}
            className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            <Bookmark className="h-4 w-4" fill={bookmarked ? "currentColor" : "none"} />
            {bookmarked ? t("quizFlowSavedToList") : t("quizFlowSaveTopic")}
          </button>
        </div>
        {quiz.timeLimitSeconds > 0 ? (
          <Timer
            totalSeconds={quiz.timeLimitSeconds}
            startedAtMs={startedAt.current}
            running
            onExpire={() => void handleSubmit()}
          />
        ) : (
          <div className="w-full rounded-lg border border-border bg-card px-4 py-3 shadow-sm sm:w-auto">
            <p className="text-xs font-medium text-muted-foreground">
              {t("quizFlowSelfPacedTimer")}
            </p>
            <p className="text-lg font-semibold tabular-nums tracking-tight text-foreground">
              {Math.floor(elapsed / 3600)
                .toString()
                .padStart(2, "0")}
              :
              {Math.floor((elapsed % 3600) / 60)
                .toString()
                .padStart(2, "0")}
              :{(elapsed % 60).toString().padStart(2, "0")}
            </p>
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-5 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div>
          {current && (
            <QuestionCard
              question={current}
              questionNumber={index + 1}
              totalQuestions={questions.length}
              selectedOption={answers[current.id] ?? null}
              onSelect={(optionIndex) =>
                setAnswers((prev) => ({ ...prev, [current.id]: optionIndex }))
              }
              onReport={openQuestionReport}
              reported={current ? reportedQuestions.includes(current.id) : false}
            />
          )}

          <div className="mt-6 grid gap-3 sm:flex sm:flex-wrap sm:items-center sm:justify-between">
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <button
                type="button"
                onClick={() => setIndex((prev) => Math.max(0, prev - 1))}
                disabled={index === 0}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-input bg-background px-4 py-2.5 text-sm font-medium text-foreground disabled:opacity-40 sm:py-2"
              >
                <ArrowLeft className="h-4 w-4" /> {t("quizFlowPrevious")}
              </button>
              <button
                type="button"
                onClick={() =>
                  current &&
                  setFlagged((prev) =>
                    prev.includes(current.id)
                      ? prev.filter((qid) => qid !== current.id)
                      : [...prev, current.id],
                  )
                }
                className={cn(
                  "inline-flex items-center justify-center gap-1.5 rounded-md border px-4 py-2.5 text-sm font-medium sm:py-2",
                  current && flagged.includes(current.id)
                    ? "border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                    : "border-input bg-background text-muted-foreground",
                )}
              >
                <Flag className="h-4 w-4" /> {t("quizFlowFlag")}
              </button>
            </div>

            {index < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setIndex((prev) => Math.min(questions.length - 1, prev + 1))}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 sm:w-auto sm:py-2"
              >
                {t("quizFlowNext")} <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60 sm:w-auto sm:py-2"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                )}
                {t("quizFlowSubmitAnswers")}
              </button>
            )}
          </div>
        </div>

        <aside className="rounded-lg border border-border bg-card p-4 shadow-sm lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t("quizFlowQuestionMap")}
            </p>
            <p className="text-xs font-medium text-muted-foreground">
              {answeredCount}/{questions.length}
            </p>
          </div>
          <div className="mt-3 grid max-h-56 grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] gap-1.5 overflow-y-auto pr-1 lg:max-h-none">
            {questions.map((question, questionIndex) => (
              <button
                key={question.id}
                type="button"
                onClick={() => setIndex(questionIndex)}
                aria-label={t("quizFlowGoToQuestion", { count: questionIndex + 1 })}
                className={cn(
                  "h-9 rounded text-xs font-medium tabular-nums transition-colors",
                  questionIndex === index && "ring-2 ring-ring",
                  flagged.includes(question.id)
                    ? "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                    : answers[question.id] !== undefined
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground",
                )}
              >
                {questionIndex + 1}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={submitting}
            className="mt-4 w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm font-medium text-foreground hover:bg-accent disabled:opacity-60 lg:py-2"
          >
            {t("quizFlowSubmitNow")}
          </button>
          <button
            type="button"
            onClick={() => setPauseDialogOpen(true)}
            className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-accent lg:py-2"
          >
            {t("quizFlowPause")}
          </button>
          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            {t("quizFlowAutoSave")}
          </p>
        </aside>
      </div>

      <AlertDialog open={pauseDialogOpen} onOpenChange={setPauseDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("quizFlowSaveQuizTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("quizFlowSaveQuizDescription")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("quizFlowKeepPracticing")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleSaveAndLeave()}>
              {t("quizFlowSaveAndLeave")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
        <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{t("quizFlowReportQuestion")}</DialogTitle>
            <DialogDescription>{t("quizFlowReportDescription")}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReportQuestion} className="space-y-4">
            <div>
              <label htmlFor="question-issue" className="block text-sm font-medium text-foreground">
                {t("quizFlowProblemLabel")}
              </label>
              <select
                id="question-issue"
                value={questionIssue}
                onChange={(event) =>
                  setQuestionIssue(event.target.value as (typeof questionIssueOptions)[number])
                }
                className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {questionIssueOptions.map((issue) => (
                  <option key={issue} value={issue}>
                    {t(issue)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="question-issue-details"
                className="block text-sm font-medium text-foreground"
              >
                {t("quizFlowAddDetails")}
                {questionIssue === "quizFlowIssueOther"
                  ? t("quizFlowRequired")
                  : t("quizFlowOptional")}
              </label>
              <textarea
                id="question-issue-details"
                value={questionIssueDetails}
                onChange={(event) => setQuestionIssueDetails(event.target.value)}
                required={questionIssue === "quizFlowIssueOther"}
                minLength={questionIssue === "quizFlowIssueOther" ? 10 : undefined}
                rows={4}
                placeholder={
                  questionIssue === "quizFlowIssueOther"
                    ? t("quizFlowOtherDetailsPlaceholder")
                    : t("quizFlowDetailsPlaceholder")
                }
                className="mt-2 w-full resize-y rounded-md border border-input bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setReportDialogOpen(false)}
                disabled={sendingQuestionReport}
                className="rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-accent disabled:opacity-60"
              >
                {t("quizFlowCancel")}
              </button>
              <button
                type="submit"
                disabled={sendingQuestionReport}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
              >
                {sendingQuestionReport && <Loader2 className="h-4 w-4 animate-spin" />}
                {sendingQuestionReport ? t("quizFlowSending") : t("quizFlowSendReport")}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
