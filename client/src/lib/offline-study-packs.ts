import { loadApiCache, removeApiCache } from "@/lib/attempt-store";

export const OFFLINE_PACK_QUESTION_LIMIT = 10;

export function getStudyPackQuizCachePath(sectionId: string): string {
  const params = new URLSearchParams({
    limit: String(OFFLINE_PACK_QUESTION_LIMIT),
    seed: "start",
  });
  return `/quizzes/${encodeURIComponent(sectionId)}?${params}`;
}

export function isStudyPackSectionCached(sectionId: string): boolean {
  return loadApiCache(getStudyPackQuizCachePath(sectionId)) !== null;
}

export function clearStudyPackSectionCache(sectionIds: readonly string[]): void {
  for (const sectionId of sectionIds) {
    removeApiCache(getStudyPackQuizCachePath(sectionId));
  }
}
