import type {
  AdminCatalogueSection,
  CatalogueStatus,
  Level,
  Quiz,
  QuizSummary,
  PublicQuiz,
} from "../types.js";
import * as catalogueEditModel from "./catalogueEditModel.js";
import type {
  CatalogueDraftInput,
  CatalogueEditRow,
} from "./catalogueEditModel.js";
import {
  expandSectionToQuestionCount,
  finalize,
  makeRng,
  normalizeQuestionText,
  type Draft,
  type SectionDefinition,
} from "./bank/helpers.js";
import {
  FULL_SECTION_CERTIFICATE_QUESTION_COUNT,
  GOLD_CERTIFICATE_QUESTION_COUNT,
  PLATINUM_CERTIFICATE_QUESTION_COUNT,
} from "../services/certificateAwards.js";
import { primarySections } from "./bank/primary.js";
import { primaryExtraSections } from "./bank/primary-extra.js";
import { secondarySections } from "./bank/secondary.js";
import { secondaryExtraSections } from "./bank/secondary-extra.js";
import { collegeSections } from "./bank/college.js";
import { collegeExtraSections } from "./bank/college-extra.js";
import { professionalSections } from "./bank/professional.js";
import { professionalExtraSections } from "./bank/professional-extra.js";
import { careerReadinessSection } from "./bank/careerReadiness.js";
import { jobReadinessAptitudeSection } from "./bank/jobReadinessAptitude.js";
import {
  primaryTopicSections,
  secondaryTopicSections,
  collegeTopicSections,
  professionalTopicSections,
} from "./bank/topics.js";
import {
  primaryExtraTopics,
  secondaryExtraTopics,
  collegeExtraTopics,
} from "./bank/topics-extra.js";
import { popularTopicSections } from "./bank/popular-topics.js";
import { gamingEsportsSections } from "./bank/gaming-esports.js";

export const PASS_MARK = 80;
export const CERTIFICATE_QUESTION_COUNT =
  FULL_SECTION_CERTIFICATE_QUESTION_COUNT;

const descriptionTails: Record<string, string> = {
  foundations:
    "Designed for confident secondary-entry preparation and durable academic understanding.",
  secondary:
    "Built for focused revision, confident recall, and steady exam-style practice.",
  college:
    "Built for higher-level practice, applied reasoning, and certificate-ready review.",
  professional:
    "Built for practical workplace review, interview preparation, and certification practice.",
  "popular-topics":
    "Built for curious learners who want quick recall, challenge, and steady progress.",
  "gaming-esports":
    "Built for curious players who want to understand games, compete thoughtfully, and play safely.",
};

function sectionDescription(levelId: string, description: string): string {
  const base = description.trim();
  if (base.length >= 80) return base;
  const tail =
    descriptionTails[levelId] ??
    "Built for focused practice, useful recall, and steady learning progress.";
  return `${base} ${tail}`;
}

const foundationPresentation: Record<
  string,
  Pick<SectionDefinition, "name" | "description">
> = {
  "foundations-mathematics": {
    name: "Quantitative Reasoning",
    description:
      "Arithmetic, fractions, estimation and introductory algebra for secondary entry.",
  },
  "foundations-english": {
    name: "English Language",
    description:
      "Vocabulary, grammar, sentence control and precise written communication.",
  },
  "foundations-science": {
    name: "Integrated Science",
    description:
      "Scientific reasoning across life science, matter, energy and the environment.",
  },
  "foundations-social-studies": {
    name: "Global Studies & Civics",
    description:
      "Geography, citizenship, institutions and evidence-based global awareness.",
  },
  "foundations-ict": {
    name: "Digital Literacy",
    description:
      "Computing concepts, online safety, information skills and responsible technology use.",
  },
  "foundations-money-time": {
    name: "Practical Numeracy & Time Management",
    description:
      "Financial calculations, time planning, schedules and applied numerical decisions.",
  },
  "foundations-reading": {
    name: "Academic Reading & Grammar",
    description:
      "Reading accuracy, grammar, punctuation and editing for secondary-level learning.",
  },
  "foundations-health": {
    name: "Health, Wellbeing & Safety",
    description:
      "Health literacy, personal safety, nutrition and responsible everyday decisions.",
  },
  "foundations-reasoning": {
    name: "Critical Thinking & Problem Solving",
    description:
      "Patterns, logic, quantitative problems and clear step-by-step reasoning.",
  },
  "foundations-arts": {
    name: "Creative Arts, Design & Music",
    description:
      "Visual design, music literacy, cultural arts and creative analysis.",
  },
  "foundations-times-tables": {
    name: "Multiplicative Reasoning",
    description:
      "Multiplication, factors, multiples and proportional reasoning for secondary entry.",
  },
  "foundations-division": {
    name: "Division, Ratios & Proportion",
    description:
      "Division, remainders, ratios and proportional reasoning in applied contexts.",
  },
  "foundations-fractions": {
    name: "Fractions, Decimals & Percentages",
    description:
      "Equivalent forms, operations and percentage reasoning for secondary mathematics.",
  },
  "foundations-measures": {
    name: "Measurement & Applied Geometry",
    description:
      "Units, conversion, perimeter, area and measurement-based problem solving.",
  },
  "foundations-time": {
    name: "Time, Schedules & Planning",
    description:
      "Durations, timetables, time zones and practical planning calculations.",
  },
  "foundations-money": {
    name: "Personal Finance & Budgeting",
    description:
      "Costs, change, discounts, budgets and sound financial decisions.",
  },
  "foundations-rounding": {
    name: "Estimation & Numerical Accuracy",
    description:
      "Rounding, significant figures, estimation and checking numerical reasonableness.",
  },
  "foundations-spelling": {
    name: "English Usage & Editing",
    description:
      "Spelling, grammar, punctuation and precise word choice in formal writing.",
  },
  "foundations-wellbeing": {
    name: "Wellbeing & Health Literacy",
    description:
      "Evidence-based personal wellbeing, prevention, safety and informed choices.",
  },
  "foundations-world": {
    name: "World Geography & Global Awareness",
    description:
      "Places, people, environments and global patterns for informed citizenship.",
  },
  "foundations-place-value": {
    name: "Number Sense & Place Value",
    description:
      "Whole numbers, decimals, place value and numerical representation.",
  },
};

function asFoundationSection(section: SectionDefinition): SectionDefinition {
  const presentation = foundationPresentation[section.id];
  return {
    ...section,
    id: section.id,
    name: presentation?.name ?? section.name,
    description: presentation?.description ?? section.description,
    difficulty: "Medium",
  };
}

const foundationSections = [
  ...primarySections,
  ...primaryExtraSections,
  ...primaryTopicSections,
  ...primaryExtraTopics,
].map(asFoundationSection);

const levelDefinitions: (Level & { sections: SectionDefinition[] })[] = [
  {
    id: "foundations",
    name: "Core Foundations",
    tagline:
      "Academic foundations for learners preparing to enter secondary education.",
    ageRange: "Secondary-entry preparation",
    order: 1,
    sections: foundationSections,
  },
  {
    id: "secondary",
    name: "Secondary Education",
    tagline: "Focused 13+ revision across core secondary-level subjects.",
    ageRange: "Ages 13+",
    order: 2,
    sections: [
      ...secondarySections,
      ...secondaryExtraSections,
      ...secondaryTopicSections,
      ...secondaryExtraTopics,
    ],
  },
  {
    id: "college",
    name: "College & University",
    tagline: "Degree-level reasoning and applied problem solving.",
    ageRange: "Ages 18+",
    order: 3,
    sections: [
      ...collegeSections,
      ...collegeExtraSections,
      ...collegeTopicSections,
      ...collegeExtraTopics,
    ],
  },
  {
    id: "professional",
    name: "Professional",
    tagline: "Workplace certification practice across every department.",
    ageRange: "Career learners",
    order: 4,
    sections: [
      ...professionalSections,
      ...professionalExtraSections,
      careerReadinessSection,
      ...professionalTopicSections,
    ],
  },
  {
    id: "job-readiness",
    name: "Job Readiness & Aptitude Tests",
    tagline:
      "Build confidence for aptitude assessments, interviews, and the workplace.",
    ageRange: "Career learners",
    order: 5,
    sections: [jobReadinessAptitudeSection],
  },
  {
    id: "popular-topics",
    name: "Football & Fan Favourites",
    tagline: "Football and the topics fans love.",
    ageRange: "Ages 13+",
    order: 6,
    sections: popularTopicSections,
  },
  {
    id: "gaming-esports",
    name: "Gaming & Esports",
    tagline: "Play, compete, create, and connect with confidence.",
    ageRange: "Ages 13+",
    order: 7,
    sections: gamingEsportsSections,
  },
];

function buildQuizzes(): Quiz[] {
  const out: Quiz[] = [];
  const uniquePrompts = new Set<string>();
  for (const level of levelDefinitions) {
    for (const section of level.sections) {
      const drafts: Draft[] = [];
      for (const item of section.build()) {
        const prompt = normalizeQuestionText(item.text);
        if (!prompt || uniquePrompts.has(prompt)) continue;
        uniquePrompts.add(prompt);
        drafts.push(item);
      }
      const questions = finalize(
        section.id,
        expandSectionToQuestionCount(section.name, drafts, section.target),
      );
      out.push({
        id: section.id,
        title: section.name,
        description: sectionDescription(level.id, section.description),
        category: section.name,
        levelId: level.id,
        levelName: level.name,
        sectionId: section.id,
        difficulty: section.difficulty,
        // Certificate-length runs are intentionally self-paced and resumable.
        timeLimitSeconds: questions.length === FULL_SECTION_CERTIFICATE_QUESTION_COUNT ? 0 : questions.length * 120,
        questions,
      });
    }
  }
  return out;
}

const quizzes: Quiz[] = buildQuizzes();
const quizIndex = new Map(quizzes.map((quiz) => [quiz.id, quiz]));

export function listBuiltInQuizzes(): Quiz[] {
  return quizzes;
}

function editMap(rows: CatalogueEditRow[]): Map<string, CatalogueEditRow> {
  return new Map(rows.map((row) => [row.sectionId, row]));
}

function withPublishedEdit(quiz: Quiz, edit?: CatalogueEditRow): Quiz | null {
  if (!edit) return quiz;
  if (!edit.published) return null;
  return {
    ...quiz,
    title: edit.publishedTitle,
    description: edit.publishedDescription,
    category: edit.publishedTitle,
    difficulty: edit.publishedDifficulty,
  };
}

function hasDraftChanges(edit: CatalogueEditRow | undefined): boolean {
  if (!edit) return false;
  return (
    edit.draftTitle !== edit.publishedTitle ||
    edit.draftDescription !== edit.publishedDescription ||
    edit.draftDifficulty !== edit.publishedDifficulty ||
    edit.draftPublished !== edit.published
  );
}

function statusFor(edit: CatalogueEditRow | undefined): CatalogueStatus {
  if (edit && !edit.published) return "unpublished";
  if (hasDraftChanges(edit)) return "draft";
  return "published";
}

function toAdminSection(
  quiz: Quiz,
  edit?: CatalogueEditRow,
): AdminCatalogueSection {
  const draftTitle = edit?.draftTitle ?? quiz.title;
  const draftDescription = edit?.draftDescription ?? quiz.description;
  const draftDifficulty = edit?.draftDifficulty ?? quiz.difficulty;
  const draftPublished = edit?.draftPublished ?? true;
  const publishedTitle = edit?.publishedTitle ?? quiz.title;
  const publishedDescription = edit?.publishedDescription ?? quiz.description;
  const publishedDifficulty = edit?.publishedDifficulty ?? quiz.difficulty;
  const published = edit?.published ?? true;

  return {
    ...toSummary({
      ...quiz,
      title: publishedTitle,
      description: publishedDescription,
      category: publishedTitle,
      difficulty: publishedDifficulty,
    }),
    baseTitle: quiz.title,
    baseDescription: quiz.description,
    baseDifficulty: quiz.difficulty,
    draftTitle,
    draftDescription,
    draftDifficulty,
    draftPublished,
    publishedTitle,
    publishedDescription,
    publishedDifficulty,
    published,
    hasDraftChanges: hasDraftChanges(edit),
    status: statusFor(edit),
    updatedAt: edit?.updatedAt ?? null,
    publishedAt: edit?.publishedAt ?? null,
  };
}

async function publishedQuizzes(levelId?: string): Promise<Quiz[]> {
  const edits = editMap(await catalogueEditModel.list());
  return quizzes
    .filter((quiz) => !levelId || quiz.levelId === levelId)
    .map((quiz) => withPublishedEdit(quiz, edits.get(quiz.id)))
    .filter((quiz): quiz is Quiz => Boolean(quiz));
}

export function toSummary(quiz: Quiz): QuizSummary {
  return {
    id: quiz.id,
    title: quiz.title,
    description: quiz.description,
    category: quiz.category,
    levelId: quiz.levelId,
    levelName: quiz.levelName,
    sectionId: quiz.sectionId,
    difficulty: quiz.difficulty,
    timeLimitSeconds: quiz.timeLimitSeconds,
    questionCount: quiz.questions.length,
  };
}

export async function listQuizzes(levelId?: string): Promise<QuizSummary[]> {
  return (await publishedQuizzes(levelId)).map(toSummary);
}

export async function listLevels() {
  const edits = editMap(await catalogueEditModel.list());
  return levelDefinitions
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((level) => {
      const sections = quizzes
        .filter((quiz) => quiz.levelId === level.id)
        .map((quiz) => withPublishedEdit(quiz, edits.get(quiz.id)))
        .filter((quiz): quiz is Quiz => Boolean(quiz))
        .map(toSummary);
      return {
        id: level.id,
        name: level.name,
        tagline: level.tagline,
        ageRange: level.ageRange,
        order: level.order,
        questionCount: sections.reduce(
          (sum, section) => sum + section.questionCount,
          0,
        ),
        sections,
      };
    });
}

export async function findQuiz(id: string): Promise<Quiz | undefined> {
  const quiz = quizIndex.get(id);
  if (!quiz) return undefined;
  return (
    withPublishedEdit(quiz, (await catalogueEditModel.find(id)) ?? undefined) ??
    undefined
  );
}

export async function listAdminSections(): Promise<AdminCatalogueSection[]> {
  const edits = editMap(await catalogueEditModel.list());
  return quizzes.map((quiz) => toAdminSection(quiz, edits.get(quiz.id)));
}

export async function saveCatalogueDraft(
  sectionId: string,
  draft: CatalogueDraftInput,
  actorId: string,
): Promise<AdminCatalogueSection | null> {
  const quiz = quizIndex.get(sectionId);
  if (!quiz) return null;
  const edit = await catalogueEditModel.saveDraft(
    sectionId,
    draft,
    {
      title: quiz.title,
      description: quiz.description,
      difficulty: quiz.difficulty,
    },
    actorId,
  );
  return toAdminSection(quiz, edit);
}

export async function publishCatalogueSection(
  sectionId: string,
  actorId: string,
): Promise<AdminCatalogueSection | null> {
  const quiz = quizIndex.get(sectionId);
  if (!quiz) return null;
  const edit = await catalogueEditModel.publishDraft(sectionId, actorId);
  return edit ? toAdminSection(quiz, edit) : null;
}

export async function listAdminAuditLog() {
  return catalogueEditModel.listAudit(30);
}

/**
 * Build the client-safe quiz. `limit` selects a run length; only the 100-, 200-,
 * and verified full-section runs can earn certificates. `seed` shuffles each run.
 */
export function toPublicQuiz(
  quiz: Quiz,
  limit?: number,
  seed?: string,
): PublicQuiz {
  const total = quiz.questions.length;
  const count = limit && limit > 0 && limit < total ? limit : total;
  let pool = quiz.questions;
  if (seed) {
    const random = makeRng(`${quiz.id}-${seed}`);
    pool = quiz.questions
      .map((question) => ({ question, sort: random() }))
      .sort((a, b) => a.sort - b.sort)
      .map((item) => item.question);
  }
  const questions = pool
    .slice(0, count)
    .map(({ id, text, options }) => ({ id, text, options }));
  return {
    id: quiz.id,
    title: quiz.title,
    description: quiz.description,
    category: quiz.category,
    levelId: quiz.levelId,
    levelName: quiz.levelName,
    sectionId: quiz.sectionId,
    difficulty: quiz.difficulty,
    timeLimitSeconds:
      count === total ? 0 : questions.length * (quiz.difficulty === "Hard" ? 120 : 60),
    totalQuestionsInSection: total,
    certificateEligible:
      count === GOLD_CERTIFICATE_QUESTION_COUNT ||
      count === PLATINUM_CERTIFICATE_QUESTION_COUNT ||
      (count === total && total === CERTIFICATE_QUESTION_COUNT),
    passMark: PASS_MARK,
    questions,
  };
}

export async function totalQuestions(): Promise<number> {
  return (await publishedQuizzes()).reduce(
    (sum, quiz) => sum + quiz.questions.length,
    0,
  );
}
