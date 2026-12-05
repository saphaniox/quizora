import { z } from "zod";
import { findQuiz } from "../models/quizModel.server";
import { requiresAccountForCertificateRun } from "../models/certificateAwards.server";
import { scoreSubmission } from "../services/scoringService.server";
import * as leaderboardModel from "../models/leaderboardModel.server";
import * as certificateModel from "../models/certificateModel.server";
import type { ControllerResult } from "./quizController.server";

const optionalCountryCode = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() !== "" ? value.trim().toUpperCase() : undefined,
  z
    .string()
    .regex(/^[A-Z]{2}$/)
    .optional(),
);
const optionalCountryName = z.preprocess(
  (value) => (typeof value === "string" && value.trim() !== "" ? value.trim() : undefined),
  z.string().max(80).optional(),
);
const optionalVisitorId = z.preprocess(
  (value) => (typeof value === "string" && value.trim() !== "" ? value.trim() : undefined),
  z
    .string()
    .min(12)
    .max(100)
    .regex(/^[A-Za-z0-9:_-]+$/)
    .optional(),
);

const answerSchema = z
  .object({
    quizId: z.string().min(1).max(120),
    playerName: z.string().trim().max(50).optional().default(""),
    visitorId: optionalVisitorId,
    countryCode: optionalCountryCode,
    countryName: optionalCountryName,
    showOnLeaderboard: z.boolean().optional().default(true),
    questionIds: z.array(z.string().min(1).max(120)).max(500).optional(),
    answers: z
      .record(z.string().max(120), z.number().int().min(0).max(20))
      .refine((answers) => Object.keys(answers).length <= 500, "Too many answers"),
    challengeId: z.string().uuid().optional(),
    timeSpentSeconds: z
      .number()
      .int()
      .min(0)
      .max(60 * 60 * 12),
  })
  .refine((value) => Boolean(value.countryCode) === Boolean(value.countryName), {
    message: "Country code and country name must be submitted together",
    path: ["countryCode"],
  });

export function submitAnswers(payload: unknown): ControllerResult {
  const parsed = answerSchema.safeParse(payload);
  if (!parsed.success) {
    return { status: 400, body: { error: "Invalid submission", details: parsed.error.format() } };
  }
  const quiz = findQuiz(parsed.data.quizId);
  if (!quiz) return { status: 404, body: { error: "Quiz not found" } };
  const questionCount =
    parsed.data.questionIds && parsed.data.questionIds.length > 0
      ? parsed.data.questionIds.length
      : Object.keys(parsed.data.answers).length;
  if (
    requiresAccountForCertificateRun(questionCount, questionCount === quiz.questions.length, false)
  ) {
    return {
      status: 401,
      body: {
        error:
          "Certificate-eligible runs require an account. Please sign in or create a free account to continue.",
      },
    };
  }
  const result = scoreSubmission(parsed.data);
  if (!result) return { status: 404, body: { error: "Quiz not found" } };
  return { status: 200, body: { result } };
}

export function getLeaderboard(
  quizId?: string | null,
  levelId?: string | null,
  challengeId?: string | null,
): ControllerResult {
  return {
    status: 200,
    body: {
      leaderboard: leaderboardModel.list({
        quizId: quizId ?? undefined,
        levelId: levelId ?? undefined,
        challengeId: challengeId ?? undefined,
        limit: 100,
      }),
    },
  };
}

export function getCertificate(code: string): ControllerResult {
  const certificate = certificateModel.findByCode(code ?? "");
  if (!certificate) return { status: 404, body: { error: "Certificate not found" } };
  return { status: 200, body: { certificate } };
}
