ALTER TABLE users
  ADD COLUMN IF NOT EXISTS preferred_language TEXT
  CHECK (preferred_language IN ('en', 'sw', 'fr', 'es', 'pt'));
