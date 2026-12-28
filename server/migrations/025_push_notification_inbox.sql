CREATE TABLE IF NOT EXISTS push_inbox (
  id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  url TEXT,
  type TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (id, user_id)
);

CREATE INDEX IF NOT EXISTS push_inbox_user_created_idx
  ON push_inbox (user_id, created_at, id);

CREATE TABLE IF NOT EXISTS push_inbox_deliveries (
  notification_id UUID NOT NULL,
  user_id UUID NOT NULL,
  device_token TEXT NOT NULL REFERENCES push_devices(token) ON DELETE CASCADE,
  delivered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (notification_id, user_id, device_token),
  FOREIGN KEY (notification_id, user_id)
    REFERENCES push_inbox(id, user_id) ON DELETE CASCADE
);
