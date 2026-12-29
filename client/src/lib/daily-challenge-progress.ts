const DAILY_CHALLENGE_DAYS_KEY = "quitech-daily-challenge-days";
const FIRST_MILESTONE = 3;
const LAST_MILESTONE = 30;
const MILESTONES = [FIRST_MILESTONE, 7, LAST_MILESTONE] as const;

export interface DailyChallengeProgress {
  completedToday: boolean;
  streak: number;
  milestoneTarget: number;
  milestoneProgress: number;
  milestoneReached: boolean;
}

function isUtcDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function offsetUtcDay(day: string, offset: number): string {
  const date = new Date(`${day}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function readCompletedDays(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const stored: unknown = JSON.parse(
      window.localStorage.getItem(DAILY_CHALLENGE_DAYS_KEY) ?? "[]",
    );
    if (!Array.isArray(stored)) return [];
    return [
      ...new Set(stored.filter((day): day is string => typeof day === "string" && isUtcDay(day))),
    ];
  } catch {
    return [];
  }
}

export function getDailyChallengeProgress(
  completedDays: readonly string[],
  today: string,
): DailyChallengeProgress {
  if (!isUtcDay(today)) {
    return {
      completedToday: false,
      streak: 0,
      milestoneTarget: FIRST_MILESTONE,
      milestoneProgress: 0,
      milestoneReached: false,
    };
  }
  const completed = new Set(completedDays.filter(isUtcDay));
  const completedToday = completed.has(today);
  const streakEnd = completedToday ? today : offsetUtcDay(today, -1);
  let streak = 0;
  while (completed.has(offsetUtcDay(streakEnd, -streak))) streak += 1;
  const milestoneTarget = MILESTONES.find((milestone) => streak < milestone) ?? LAST_MILESTONE;

  return {
    completedToday,
    streak,
    milestoneTarget,
    milestoneProgress: Math.min(streak, milestoneTarget),
    milestoneReached: streak >= LAST_MILESTONE,
  };
}

export function loadDailyChallengeProgress(today = new Date().toISOString().slice(0, 10)) {
  return getDailyChallengeProgress(readCompletedDays(), today);
}

export function recordDailyChallengeCompletion(
  challengeDate: string,
  today = new Date().toISOString().slice(0, 10),
): boolean {
  if (!isUtcDay(challengeDate) || challengeDate !== today || typeof window === "undefined") {
    return false;
  }

  const completedDays = readCompletedDays();
  if (completedDays.includes(challengeDate)) return true;

  try {
    window.localStorage.setItem(
      DAILY_CHALLENGE_DAYS_KEY,
      JSON.stringify([...completedDays, challengeDate].slice(-365)),
    );
    return true;
  } catch {
    return false;
  }
}

export function clearDailyChallengeProgress(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(DAILY_CHALLENGE_DAYS_KEY);
  }
}
