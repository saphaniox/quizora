import { pool } from "../db.js";
import type { LearnerSettings, RevisionQuestion } from "../types.js";

type SettingsRow = {
  weekly_goal: number;
  activity_count: number;
  review_queue: RevisionQuestion[];
};

const defaultSettings: LearnerSettings = {
  weeklyGoal: 3,
  weeklyCompleted: 0,
  reviewQueue: [],
};

export async function get(userId: string): Promise<LearnerSettings> {
  const result = await pool.query<SettingsRow>(
    `SELECT weekly_goal, activity_count, review_queue
     FROM learner_settings
     WHERE user_id = $1 AND activity_week_start = date_trunc('week', CURRENT_DATE)::date`,
    [userId],
  );
  const row = result.rows[0];
  if (!row) {
    const saved = await pool.query<
      Pick<SettingsRow, "weekly_goal" | "review_queue">
    >(
      `SELECT weekly_goal, review_queue FROM learner_settings WHERE user_id = $1`,
      [userId],
    );
    const existing = saved.rows[0];
    return {
      ...defaultSettings,
      weeklyGoal: existing?.weekly_goal ?? defaultSettings.weeklyGoal,
      reviewQueue: existing?.review_queue ?? [],
    };
  }
  return {
    weeklyGoal: row.weekly_goal,
    weeklyCompleted: row.activity_count,
    reviewQueue: row.review_queue ?? [],
  };
}

export async function save(
  userId: string,
  settings: Pick<LearnerSettings, "weeklyGoal" | "reviewQueue">,
): Promise<LearnerSettings> {
  await pool.query(
    `INSERT INTO learner_settings (user_id, weekly_goal, review_queue)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id) DO UPDATE SET
       weekly_goal = EXCLUDED.weekly_goal,
       review_queue = EXCLUDED.review_queue,
       updated_at = NOW()`,
    [userId, settings.weeklyGoal, JSON.stringify(settings.reviewQueue)],
  );
  return get(userId);
}

export async function recordWeeklyCompletion(userId: string): Promise<void> {
  await pool.query(
    `INSERT INTO learner_settings (user_id, activity_week_start, activity_count)
     VALUES ($1, date_trunc('week', CURRENT_DATE)::date, 1)
     ON CONFLICT (user_id) DO UPDATE SET
       activity_count = CASE
         WHEN learner_settings.activity_week_start < date_trunc('week', CURRENT_DATE)::date
           THEN 1
         ELSE learner_settings.activity_count + 1
       END,
       activity_week_start = date_trunc('week', CURRENT_DATE)::date,
       updated_at = NOW()`,
    [userId],
  );
}
