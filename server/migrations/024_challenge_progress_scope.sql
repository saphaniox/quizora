UPDATE quiz_progress
SET challenge_id = '00000000-0000-0000-0000-000000000000'
WHERE challenge_id IS NULL;

ALTER TABLE quiz_progress
  ALTER COLUMN challenge_id SET DEFAULT '00000000-0000-0000-0000-000000000000',
  ALTER COLUMN challenge_id SET NOT NULL;

ALTER TABLE quiz_progress
  DROP CONSTRAINT IF EXISTS quiz_progress_pkey;

ALTER TABLE quiz_progress
  ADD PRIMARY KEY (user_id, quiz_id, challenge_id);
