import { Fragment, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Search,
  Sparkles,
  GraduationCap,
  Award,
  Users,
  Trophy,
  BookOpen,
  CheckCircle2,
  Gamepad2,
  Globe2,
  HeartHandshake,
  Layers3,
  LogIn,
  RefreshCw,
  UserPlus,
  CalendarDays,
  BookOpenCheck,
  ArrowRight,
  RotateCcw,
  Target,
} from "lucide-react";
import {
  getAccountProgressList,
  getCurrentUser,
  getLearnerSettings,
  getLevels,
  getLearningLessons,
  getMyActivity,
  saveLearnerSettings,
} from "@/lib/api";
import { QuizCard } from "@/components/QuizCard";
import { FeedbackForm } from "@/components/FeedbackForm";
import { cn } from "@/lib/utils";
import { offlineCatalogue } from "@/lib/offline-catalogue";
import { NativeCatalogueAd } from "@/components/NativeCatalogueAd";
import { notifications } from "@/lib/notifications";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Quitech: Learn, Challenge & Progress" },
      {
        name: "description",
        content:
          "Quitech helps learners 13+ challenge themselves, build knowledge, and earn verifiable certificates across academic subjects, career skills, football, and other fan favourites.",
      },
      { property: "og:title", content: "Quitech: Learn, Challenge & Progress" },
      {
        property: "og:description",
        content:
          "Timed quizzes, instant feedback, leaderboards, and verifiable certificates from the Quitech app.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://quitech.online/" },
      { property: "og:image", content: "https://quitech.online/logo.png" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://quitech.online/" }],
  }),
  component: HomePage,
});

const practiceNotes = [
  { icon: CheckCircle2, key: "practiceNoteStart" },
  { icon: RefreshCw, key: "practiceNoteReview" },
  { icon: HeartHandshake, key: "practiceNoteSave" },
] as const;

function HomePage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["levels"],
    queryFn: () => getLevels(),
    initialData: offlineCatalogue,
    staleTime: 0,
  });
  const { data: accountData, isLoading: accountLoading } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: () => getCurrentUser(),
    retry: false,
  });

  const levels = useMemo(() => data?.levels ?? [], [data]);
  const practiceQuestionCount = Math.max(
    data?.totalQuestions ?? 0,
    offlineCatalogue.totalQuestions,
  );
  const user = accountData?.user ?? null;
  const showAuthActions = !accountLoading && !user;
  const accountProgress = useQuery({
    queryKey: ["account-progress"],
    queryFn: () => getAccountProgressList(),
    enabled: Boolean(user),
    retry: false,
  });
  const accountActivity = useQuery({
    queryKey: ["account-activity"],
    queryFn: () => getMyActivity(),
    enabled: Boolean(user),
    retry: false,
  });
  const learnerSettings = useQuery({
    queryKey: ["learner-settings"],
    queryFn: () => getLearnerSettings(),
    enabled: Boolean(user),
    retry: false,
  });
  const learningLessons = useQuery({
    queryKey: ["learning", "lessons"],
    queryFn: getLearningLessons,
    enabled: Boolean(
      user &&
      learnerSettings.data?.settings.reviewQueue.some(
        (item) => new Date(item.dueAt).getTime() <= Date.now(),
      ),
    ),
    staleTime: 60_000,
  });
  const [activeLevel, setActiveLevel] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const quizSectionRef = useRef<HTMLDivElement>(null);

  const currentLevelId = activeLevel ?? levels[0]?.id ?? null;
  const currentLevel = levels.find((level) => level.id === currentLevelId);
  const savedQuiz = accountProgress.data?.progress
    .slice()
    .sort((left, right) => right.savedAt.localeCompare(left.savedAt))[0];
  const dueReviewCount =
    learnerSettings.data?.settings.reviewQueue.filter(
      (item) => new Date(item.dueAt).getTime() <= Date.now(),
    ).length ?? 0;
  const nextDueReview = learnerSettings.data?.settings.reviewQueue
    .filter((item) => new Date(item.dueAt).getTime() <= Date.now())
    .sort((left, right) => left.dueAt.localeCompare(right.dueAt))[0];
  const reviewLesson = nextDueReview
    ? learningLessons.data?.lessons.find((lesson) => lesson.quizSectionId === nextDueReview.quizId)
    : undefined;
  const recentQuiz = accountActivity.data?.history[0];
  const firstQuiz = levels[0]?.sections[0];

  const changeWeeklyGoal = async (weeklyGoal: number) => {
    const settings = learnerSettings.data?.settings;
    if (!settings) return;
    try {
      const { settings: updated } = await saveLearnerSettings({
        weeklyGoal,
        reviewQueue: settings.reviewQueue,
      });
      queryClient.setQueryData(["learner-settings"], { settings: updated });
    } catch (failure) {
      notifications.error(t("couldntUpdateWeeklyGoal"), {
        description: failure instanceof Error ? failure.message : t("tryAgainSoon"),
      });
    }
  };

  const categoryIcons = [BookOpen, GraduationCap, Globe2, Award, Trophy, Gamepad2];

  const sections = useMemo(() => {
    const list = currentLevel?.sections ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return list;
    return list.filter(
      (section) =>
        section.title.toLowerCase().includes(term) ||
        section.description.toLowerCase().includes(term) ||
        section.category.toLowerCase().includes(term),
    );
  }, [currentLevel, search]);

  return (
    <div>
      <section className="relative isolate overflow-hidden border-b border-border bg-background">
        <img
          src="/hero-study.webp"
          alt=""
          aria-hidden="true"
          className="absolute inset-x-0 top-0 -z-20 h-96 w-full object-cover object-[72%_center] sm:inset-0 sm:h-full sm:object-center"
        />
        <div className="absolute inset-x-0 top-0 -z-10 h-96 bg-linear-to-b from-background/25 via-background/70 to-background sm:inset-0 sm:h-full sm:bg-linear-to-r sm:from-background sm:via-background/90 sm:to-background/35 sm:dark:from-background sm:dark:via-background/95 sm:dark:to-background/70" />

        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/85 px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            {data
              ? t("homeQuestionCount", { count: practiceQuestionCount.toLocaleString() })
              : t("homeQuestionFallback")}{" "}
            {t("learnersAge")}
          </span>
          <h1 className="mt-5 max-w-3xl text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
            {t("homeHeadline")}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {t("homeIntro")}
          </p>

          {showAuthActions && (
            <div className="mt-7 grid gap-3 sm:flex sm:flex-row">
              <Link
                to="/auth"
                search={{ mode: "signup" }}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <UserPlus className="h-4 w-4" />
                {t("createFreeAccount")}
              </Link>
              <Link
                to="/auth"
                className="inline-flex items-center justify-center gap-2 rounded-md border border-input bg-background px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
              >
                <LogIn className="h-4 w-4" />
                Sign in
              </Link>
            </div>
          )}

          <div className="mt-6 flex max-w-3xl flex-wrap gap-2">
            {practiceNotes.map(({ icon: Icon, key }) => (
              <span
                key={key}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur"
              >
                <Icon className="h-3.5 w-3.5 text-primary" />
                {t(key)}
              </span>
            ))}
          </div>

          <dl className="mt-10 grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              { icon: GraduationCap, label: t("learningPaths"), value: levels.length || "5" },
              {
                icon: Users,
                label: t("quizSections"),
                value: levels.reduce((n, l) => n + l.sections.length, 0) || "-",
              },
              { icon: Award, label: t("certificatePassMark"), value: "50%" },
            ].map(({ icon: Icon, label, value }) => (
              <div
                key={label}
                className="rounded-lg border border-border bg-card/85 p-4 shadow-sm backdrop-blur"
              >
                <Icon className="h-5 w-5 text-primary" />
                <dt className="mt-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {label}
                </dt>
                <dd className="text-2xl font-semibold text-card-foreground">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {user && (
        <section className="mx-auto grid max-w-7xl gap-4 px-4 py-6 sm:px-6 lg:grid-cols-[1.2fr_0.8fr] lg:px-8">
          <div className="rounded-lg border border-primary/25 bg-primary/5 p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              {t("nextStep")}
            </p>
            <h2 className="mt-2 text-xl font-semibold text-foreground">
              {savedQuiz
                ? t("nextPickUp")
                : dueReviewCount
                  ? t("nextStrengthen")
                  : recentQuiz
                    ? t("nextBuild")
                    : t("nextChoose")}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {savedQuiz
                ? t("unfinishedQuizSaved")
                : dueReviewCount
                  ? t(
                      dueReviewCount === 1
                        ? "oneQuestionReadyForReview"
                        : "questionsReadyForReview",
                      { count: dueReviewCount },
                    )
                  : recentQuiz
                    ? t("continuePractising", { title: recentQuiz.quizTitle })
                    : t("quickRoundToStart")}
            </p>
            {savedQuiz ? (
              <a
                href={`/quizzes/${encodeURIComponent(savedQuiz.quizId)}${
                  savedQuiz.challengeId
                    ? `?challengeId=${encodeURIComponent(savedQuiz.challengeId)}`
                    : ""
                }`}
                className="mt-4 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                {t("resumeQuiz")} <ArrowRight className="h-4 w-4" />
              </a>
            ) : dueReviewCount ? (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Link
                  to="/revision"
                  className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                  {t("reviewNow")} <ArrowRight className="h-4 w-4" />
                </Link>
                {reviewLesson && (
                  <Link
                    to="/learn/$slug"
                    params={{ slug: reviewLesson.slug }}
                    className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
                  >
                    {t("reviewRelatedLesson")}
                  </Link>
                )}
                {learningLessons.isError && (
                  <span className="text-xs text-muted-foreground" role="status">
                    {t("relatedLessonUnavailable")}
                  </span>
                )}
              </div>
            ) : recentQuiz ? (
              <Link
                to="/quizzes/$id"
                params={{ id: recentQuiz.quizId }}
                className="mt-4 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                {t("practiseAgain")} <ArrowRight className="h-4 w-4" />
              </Link>
            ) : firstQuiz ? (
              <Link
                to="/quizzes/$id"
                params={{ id: firstQuiz.id }}
                className="mt-4 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                {t("startQuickRound")} <ArrowRight className="h-4 w-4" />
              </Link>
            ) : null}
          </div>

          <div className="rounded-lg border border-border bg-card p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              <h2 className="font-semibold text-foreground">{t("weeklyGoal")}</h2>
            </div>
            {learnerSettings.data ? (
              <>
                <p className="mt-2 text-sm text-muted-foreground">
                  {t("weeklyQuizzesCompleted", {
                    completed: learnerSettings.data.settings.weeklyCompleted,
                    goal: learnerSettings.data.settings.weeklyGoal,
                  })}
                </p>
                <div
                  className="mt-3 h-2 overflow-hidden rounded-full bg-secondary"
                  role="progressbar"
                  aria-label={t("weeklyGoalProgress")}
                  aria-valuemin={0}
                  aria-valuemax={learnerSettings.data.settings.weeklyGoal}
                  aria-valuenow={Math.min(
                    learnerSettings.data.settings.weeklyCompleted,
                    learnerSettings.data.settings.weeklyGoal,
                  )}
                >
                  <div
                    className="h-full rounded-full bg-primary transition-[width]"
                    style={{
                      width: `${Math.min(
                        100,
                        (learnerSettings.data.settings.weeklyCompleted /
                          learnerSettings.data.settings.weeklyGoal) *
                          100,
                      )}%`,
                    }}
                  />
                </div>
                <div className="mt-4 flex flex-wrap gap-2" aria-label={t("setWeeklyGoal")}>
                  {[1, 3, 5, 7].map((goal) => (
                    <button
                      key={goal}
                      type="button"
                      aria-pressed={learnerSettings.data.settings.weeklyGoal === goal}
                      onClick={() => void changeWeeklyGoal(goal)}
                      className={cn(
                        "rounded-md border px-3 py-1.5 text-xs font-medium",
                        learnerSettings.data.settings.weeklyGoal === goal
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border text-muted-foreground hover:border-primary/40",
                      )}
                    >
                      {t("quizzesPerWeek", { count: goal })}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">
                {learnerSettings.isError ? t("goalUnavailable") : t("goalLoading")}
              </p>
            )}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {isLoading && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-52 animate-pulse rounded-lg border border-border bg-muted/50"
              />
            ))}
          </div>
        )}

        {!isLoading && (
          <>
            <div className="flex flex-col gap-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                  {t("browseCatalogue")}
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
                  {t("catalogueHeadline")}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">{t("catalogueDescription")}</p>
              </div>

              <div
                className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
                role="tablist"
                aria-label={t("quizCategories")}
              >
                {levels.map((level, index) => {
                  const Icon = categoryIcons[index % categoryIcons.length] ?? Layers3;
                  const selected = level.id === currentLevelId;
                  return (
                    <button
                      key={level.id}
                      role="tab"
                      aria-selected={selected}
                      onClick={() => {
                        setActiveLevel(level.id);
                        window.requestAnimationFrame(() => {
                          quizSectionRef.current?.scrollIntoView({
                            behavior: "smooth",
                            block: "start",
                          });
                        });
                      }}
                      className={cn(
                        "group flex min-w-0 items-center gap-3 rounded-lg border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        selected
                          ? "border-primary bg-primary text-primary-foreground shadow-sm"
                          : "border-border bg-card text-foreground hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm",
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                          selected ? "bg-primary-foreground/15" : "bg-secondary",
                        )}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">{level.name}</span>
                        <span
                          className={cn(
                            "mt-1 block text-xs",
                            selected ? "text-primary-foreground/75" : "text-muted-foreground",
                          )}
                        >
                          {level.sections.length} quizzes - {level.questionCount.toLocaleString()}{" "}
                          questions
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full max-w-xl">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t("searchSubjectSkill")}
                  aria-label={t("searchSubjectSkill")}
                  className="w-full rounded-md border border-input bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
            </div>

            {currentLevel && (
              <div ref={quizSectionRef} id="quiz-sections" className="mt-8 scroll-mt-24">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-semibold tracking-tight text-foreground">
                      {t("sectionQuizzesTitle", { name: currentLevel.name })}
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {currentLevel.tagline} - {currentLevel.ageRange} -{" "}
                      {t("categoryQuestionCount", {
                        count: currentLevel.questionCount.toLocaleString(),
                      })}
                    </p>
                  </div>
                  <span className="hidden text-sm font-medium text-muted-foreground sm:block">
                    {t("sectionAvailable", { count: sections.length })}
                  </span>
                </div>
              </div>
            )}

            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {sections.map((section, index) => (
                <Fragment key={section.id}>
                  <QuizCard quiz={section} />
                  {(index + 1) % 5 === 0 && <NativeCatalogueAd />}
                </Fragment>
              ))}
            </div>

            {sections.length === 0 && (
              <p className="mt-10 text-center text-sm text-muted-foreground">
                {t("catalogueNoResults", { search })}
              </p>
            )}

            <div className="mt-16">
              <FeedbackForm />
            </div>
          </>
        )}
      </section>

      <section
        className="mx-auto grid max-w-7xl gap-3 px-4 py-6 sm:grid-cols-2 sm:px-6 xl:grid-cols-4 lg:px-8"
        aria-label={t("learningTools")}
      >
        {[
          {
            to: "/learn",
            icon: BookOpenCheck,
            title: "studyLesson",
            copy: "chooseCourse",
          },
          {
            to: "/daily-challenge",
            icon: CalendarDays,
            title: "dailyChallenge",
            copy: "focusedQuiz",
          },
          {
            to: "/study-guides",
            icon: BookOpen,
            title: "studyGuides",
            copy: "steadyRoutine",
          },
          {
            to: "/revision-notes",
            icon: BookOpenCheck,
            title: "revisionNotes",
            copy: "refreshIdeas",
          },
          {
            to: "/revision",
            icon: RotateCcw,
            title: "revisionQueue",
            copy: "missedQuestions",
          },
        ].map(({ to, icon: Icon, title, copy }) => (
          <Link
            key={to}
            to={to}
            className="group flex items-start gap-3 rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-accent/40"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block font-semibold text-foreground">{t(title)}</span>
              <span className="mt-1 block text-sm text-muted-foreground">{t(copy)}</span>
            </span>
          </Link>
        ))}
      </section>
    </div>
  );
}
