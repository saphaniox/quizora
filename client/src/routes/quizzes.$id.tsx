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

export const Route = createFileRoute("/quizzes/$id")({
  head: ({ params }) => ({
    meta: [
      { title: "Take a quiz - Quitech" },
      {
        name: "description",
        content: "Timed multiple-choice quiz with instant scoring, explanations and certificates.",
      },
      { property: "og:title", content: "Take a quiz - Quitech" },
      {
        property: "og:description",
        content: "Timed multiple-choice quiz with instant scoring and explanations.",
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
  "The answer marked correct is wrong",
  "The question is unclear or confusing",
  "There is a spelling or grammar mistake",
  "The question has outdated information",
  "This question is duplicated",
  "Other",
] as const;

function storedCountryToOption(country: PlayerCountry | null): CountryDialCode | null {
  if (!country) return null;
  return findCountryByIso(country.iso) ?? { iso: country.iso, name: country.name, dialCode: "" };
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
  const navigate = useNavigate();

  const [challengeId, setChallengeId] = useState<string | undefined>(challengeIdFromLocation);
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
  const { data, isLoading, isError, error, refetch } = useQuery({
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
      playerName: playerName.trim() || "Anonymous",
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
      const savedPlayerName = result.playerName || playerName.trim() || "Anonymous";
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
      clearProgress(quiz.id, activeChallengeId);
      notifications.success("All done!", {
        description: `You scored ${result.percentage}%. Your result is ready to see.`,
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
        notifications.success("Your result is safe here", {
          description: "We’ll send it as soon as your connection is back.",
        });
      }
      const message =
        submitFailure instanceof Error
          ? submitFailure.message
          : "Please check your connection and try again.";
      notifications.error("We couldn’t send your answers", {
        description: `${message} Your progress is still saved on this device.`,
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
    account?.id,
    navigate,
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
    if (questionIssue === "Other" && questionIssueDetails.trim().length < 10) {
      notifications.error("Please describe the issue", {
        description: "Add at least 10 characters so we can understand what needs attention.",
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
          `Reported issue: ${questionIssue}`,
          questionIssueDetails.trim() ? `Learner details: ${questionIssueDetails.trim()}` : "",
        ]
          .filter(Boolean)
          .join("\n"),
        ...(contact ? { contact } : {}),
      });
      setReportedQuestions((previous) => [...previous, current.id]);
      setReportDialogOpen(false);
      notifications.success("Thanks for letting us know", {
        description: "We’ll take a closer look at this question.",
      });
    } catch (failure) {
      notifications.error("We couldn’t send your note just now", {
        description:
          failure instanceof Error ? failure.message : "Please try again in a little while.",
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
      notifications.success("Your progress is saved", {
        description: "Pick up right where you left off in My progress.",
      });
      if (window.history.length > 1) window.history.back();
      else void navigate({ to: "/" });
    } catch (failure) {
      notifications.error("We couldn’t save your progress", {
        description:
          failure instanceof Error
            ? failure.message
            : "Please check your connection and try again.",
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
    const savedName = playerName.trim() || account?.displayName || "Anonymous";
    setMode(activeChallengeId ? 10 : selectedMode);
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
  const availableQuizModes: { value: Mode; title: string; copy: string }[] = [
    {
      value: 10,
      title: "Quick practice",
      copy: "10 shuffled questions. A small start still counts.",
    },
    {
      value: 25,
      title: "Focused practice",
      copy: "25 shuffled questions when you want a real rhythm.",
    },
    {
      value: 50,
      title: "Extended practice",
      copy: "50 shuffled questions for serious revision.",
    },
    ...(setupQuestionCount && setupQuestionCount >= 100
      ? [
          {
            value: 100 as const,
            title: "Gold certificate quiz",
            copy: "Complete 100 questions and score at least 80% to earn Gold.",
          },
        ]
      : []),
    ...(setupQuestionCount && setupQuestionCount >= 200
      ? [
          {
            value: 200 as const,
            title: "Platinum certificate quiz",
            copy: "Complete 200 questions and score at least 80% to earn Platinum.",
          },
        ]
      : []),
    {
      value: "full",
      title:
        setupQuestionCount === 500 ? "Full section (Diamond certificate eligible)" : "Full section",
      copy:
        setupQuestionCount === 500
          ? "Complete all 500 questions and score at least 80% to earn Diamond."
          : setupQuestionCount === 200
            ? "Complete all 200 questions and score at least 80% to earn Platinum."
            : setupQuestionCount === 100
              ? "Complete all 100 questions and score at least 80% to earn Gold."
              : setupQuestionCount
                ? `All ${setupQuestionCount} available questions for focused practice.`
                : "All available questions for focused practice.",
    },
  ];
  const quizModes = activeChallengeId
    ? availableQuizModes.filter((option) => option.value === 10)
    : availableQuizModes;

  const createChallenge = () => {
    try {
      const newChallengeId = createChallengeId();
      const url = new URL(window.location.href);
      url.searchParams.set("challengeId", newChallengeId);
      window.history.replaceState(window.history.state, "", url);
      setChallengeId(newChallengeId);
    } catch (failure) {
      notifications.error("We couldn’t create a challenge", {
        description: failure instanceof Error ? failure.message : "Please try again.",
      });
    }
  };

  const shareChallengeLink = async () => {
    if (!activeChallengeId) return;
    const link = webAppUrl(`/quizzes/${encodeURIComponent(id)}?challengeId=${activeChallengeId}`);
    try {
      if (Capacitor.isNativePlatform()) {
        await Share.share({
          title: "Join my Quitech challenge",
          text: "Take the same 10-question round and compare scores with me.",
          url: link,
          dialogTitle: "Invite friends to your challenge",
        });
      } else if (navigator.share) {
        await navigator.share({
          title: "Join my Quitech challenge",
          text: "Take the same 10-question round and compare scores with me.",
          url: link,
        });
      } else {
        await navigator.clipboard.writeText(link);
        setChallengeCopied(true);
        window.setTimeout(() => setChallengeCopied(false), 2000);
      }
    } catch (failure) {
      if (failure instanceof DOMException && failure.name === "AbortError") return;
      notifications.error("We couldn’t share the challenge link", {
        description: failure instanceof Error ? failure.message : "Please try copying it again.",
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
          <ArrowLeft className="h-4 w-4" /> All sections
        </Link>

        <div className="mt-6 rounded-lg border border-border bg-card p-5 shadow-sm sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight text-card-foreground">
            Set up your practice
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Add the name you want on your score. You can add a country too, or leave it blank.
          </p>

          <label htmlFor="player-name" className="mt-6 block text-sm font-medium text-foreground">
            Your name
          </label>
          <input
            id="player-name"
            value={playerName}
            maxLength={50}
            onChange={(event) => setPlayerName(event.target.value)}
            placeholder="e.g. Kamanzi Delvin"
            className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />

          <div className="mt-5">
            <div className="rounded-lg border border-border bg-secondary/40 p-4">
              <div className="flex gap-3">
                <Flag className="mt-1 h-4 w-4 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <CountrySelect
                    id="attempt-country"
                    label="Country (optional)"
                    value={attemptCountry}
                    onChange={setAttemptCountry}
                    placeholder="Choose a country or leave blank"
                    allowEmpty
                  />
                  <p className="mt-2 text-xs leading-5 text-muted-foreground">
                    Your chosen country will appear on leaderboards and certificates.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <p className="mt-6 text-sm font-medium text-foreground">Choose how you want to take it</p>
          {activeChallengeId ? (
            <section className="mt-4 rounded-lg border border-primary/30 bg-primary/5 p-4">
              <div className="flex items-start gap-3">
                <Users className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Friend challenge</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Everyone gets the same 10-question round. Your score will appear on this
                    challenge’s leaderboard.
                  </p>
                  <button
                    type="button"
                    onClick={() => void shareChallengeLink()}
                    className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
                  >
                    <Copy className="h-4 w-4" />
                    {challengeCopied ? "Challenge link copied" : "Share invite link"}
                  </button>
                </div>
              </div>
            </section>
          ) : (
            <button
              type="button"
              onClick={createChallenge}
              className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-md border border-primary/30 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/5"
            >
              <Users className="h-4 w-4" />
              Create a 10-question friend challenge
            </button>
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
                    {option.title}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{option.copy}</span>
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
              Checking your account before starting a certificate run...
            </p>
          )}

          {!setupData && (
            <p className="mt-3 text-xs text-muted-foreground" role="status">
              {setupError
                ? "We couldn’t load this section’s details, so the full quiz is unavailable right now."
                : "Loading section details before opening the full quiz..."}
            </p>
          )}

          {certificatePromptMode !== null && !account?.id && (
            <section
              className="mt-5 rounded-lg border border-primary/30 bg-primary/5 p-4"
              aria-live="polite"
            >
              <h2 className="text-sm font-semibold text-foreground">Make this achievement yours</h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                You chose the{" "}
                {certificatePromptMode === "full"
                  ? `full ${setupQuestionCount}-question`
                  : `${certificatePromptMode}-question`}{" "}
                run. Create a free account or sign in before starting so your result and any
                certificate you earn stay connected to you. You’ll come right back here to begin.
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
                  Create a free account
                </Link>
                <Link
                  to="/auth"
                  search={{ next: `/quizzes/${encodeURIComponent(id)}` } as never}
                  className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  I already have an account
                </Link>
                <button
                  type="button"
                  onClick={() => setCertificatePromptMode(null)}
                  className="text-sm text-muted-foreground underline-offset-4 hover:underline"
                >
                  Maybe later
                </button>
              </div>
            </section>
          )}

          {savedProgress && !challengeId && (
            <div className="mt-4 rounded-lg border border-primary/40 bg-primary/5 p-4">
              <p className="text-sm font-medium text-primary">
                You have an unfinished attempt - {Object.keys(savedProgress.answers).length}{" "}
                answered, saved {new Date(savedProgress.savedAt).toLocaleString()}.
              </p>
              <button
                type="button"
                onClick={resumeSaved}
                className="mt-3 w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                Resume where I left off
              </button>
            </div>
          )}

          {!playerName.trim() && (
            <p className="mt-4 text-xs text-muted-foreground">
              Enter your name to unlock the start options.
            </p>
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
          Getting your questions ready...
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <p className="font-medium text-foreground">We could not get this section ready.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          The connection failed with {(error as Error)?.message}. Try again in a moment.
        </p>
        <button
          onClick={() => void refetch()}
          className="mt-4 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Try again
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
            {answeredCount} of {questions.length} answered
            {quiz.certificateEligible ? " - certificate eligible" : " - practice run"}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            One question at a time. Flag anything you want to revisit before submitting.
          </p>
          <button
            type="button"
            onClick={() => setBookmarked(toggleBookmark(id))}
            className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            <Bookmark className="h-4 w-4" fill={bookmarked ? "currentColor" : "none"} />
            {bookmarked ? "Saved to your list" : "Save this topic for later"}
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
            <p className="text-xs font-medium text-muted-foreground">Self-paced - time on task</p>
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
                <ArrowLeft className="h-4 w-4" /> Previous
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
                <Flag className="h-4 w-4" /> Flag
              </button>
            </div>

            {index < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setIndex((prev) => Math.min(questions.length - 1, prev + 1))}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 sm:w-auto sm:py-2"
              >
                Next <ArrowRight className="h-4 w-4" />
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
                Submit answers
              </button>
            )}
          </div>
        </div>

        <aside className="rounded-lg border border-border bg-card p-4 shadow-sm lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Question map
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
                aria-label={`Go to question ${questionIndex + 1}`}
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
            Submit now
          </button>
          <button
            type="button"
            onClick={() => setPauseDialogOpen(true)}
            className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-accent lg:py-2"
          >
            Pause and come back
          </button>
          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            Your answers are saved automatically on this device.
          </p>
        </aside>
      </div>

      <AlertDialog open={pauseDialogOpen} onOpenChange={setPauseDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Save this quiz for later?</AlertDialogTitle>
            <AlertDialogDescription>
              Your answers and current question have been saved. You can resume this quiz from My
              progress whenever you are ready.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep practicing</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleSaveAndLeave()}>
              Save and leave
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
        <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Report a question</DialogTitle>
            <DialogDescription>
              Tell us what is wrong so our team can review this question.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReportQuestion} className="space-y-4">
            <div>
              <label htmlFor="question-issue" className="block text-sm font-medium text-foreground">
                What is the problem?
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
                  <option key={issue}>{issue}</option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="question-issue-details"
                className="block text-sm font-medium text-foreground"
              >
                Add details {questionIssue === "Other" ? "(required)" : "(optional)"}
              </label>
              <textarea
                id="question-issue-details"
                value={questionIssueDetails}
                onChange={(event) => setQuestionIssueDetails(event.target.value)}
                required={questionIssue === "Other"}
                minLength={questionIssue === "Other" ? 10 : undefined}
                rows={4}
                placeholder={
                  questionIssue === "Other"
                    ? "Describe the problem with this question..."
                    : "Share any details that will help us review it..."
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
                Cancel
              </button>
              <button
                type="submit"
                disabled={sendingQuestionReport}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
              >
                {sendingQuestionReport && <Loader2 className="h-4 w-4 animate-spin" />}
                {sendingQuestionReport ? "Sending..." : "Send report"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
