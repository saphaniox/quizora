CREATE TABLE IF NOT EXISTS learner_settings (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  weekly_goal INTEGER NOT NULL DEFAULT 3 CHECK (weekly_goal BETWEEN 1 AND 7),
  review_queue JSONB NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(review_queue) = 'array'),
  activity_week_start DATE NOT NULL DEFAULT date_trunc('week', CURRENT_DATE)::date,
  activity_count INTEGER NOT NULL DEFAULT 0 CHECK (activity_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE leaderboard
  ADD COLUMN IF NOT EXISTS challenge_id UUID;

ALTER TABLE quiz_progress
  ADD COLUMN IF NOT EXISTS challenge_id UUID;

CREATE INDEX IF NOT EXISTS leaderboard_challenge_rank_idx
  ON leaderboard (challenge_id, quiz_id, percentage DESC, time_spent_seconds ASC)
  WHERE challenge_id IS NOT NULL;
