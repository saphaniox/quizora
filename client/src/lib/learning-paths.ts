import type { LearningLesson, LearningProgress } from "@/lib/api";

export interface LearningPath {
  id: string;
  levelId: string;
  levelName: string;
  subject: string;
  lessons: LearningLesson[];
  completedCount: number;
  nextLessonSlug: string | null;
}

export function buildLearningPaths(
  lessons: LearningLesson[],
  progress: LearningProgress[],
): LearningPath[] {
  const completedLessons = new Set(
    progress.filter((item) => item.status === "completed").map((item) => item.lessonSlug),
  );
  const paths = new Map<string, LearningPath>();

  for (const lesson of lessons) {
    const id = `${lesson.levelId}:${lesson.subject}`;
    let path = paths.get(id);
    if (!path) {
      path = {
        id,
        levelId: lesson.levelId,
        levelName: lesson.levelName,
        subject: lesson.subject,
        lessons: [],
        completedCount: 0,
        nextLessonSlug: null,
      };
      paths.set(id, path);
    }

    path.lessons.push(lesson);
    if (completedLessons.has(lesson.slug)) {
      path.completedCount += 1;
    } else {
      path.nextLessonSlug ??= lesson.slug;
    }
  }

  return [...paths.values()];
}
