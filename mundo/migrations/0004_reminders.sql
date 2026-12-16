-- Push for the daily reminder (pwa-kit push/db/push.sql, with a user column:
-- Mundo has many learners). Rows the push service reports gone are deleted.
CREATE TABLE push_subs (
  endpoint TEXT PRIMARY KEY,
  user_sub TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX push_subs_user ON push_subs (user_sub);

-- The reminder: the learner's local time for it ('18:30', NULL for none),
-- their time zone (from the app's requests), and the local date of the last
-- one sent, so it comes once a day.
ALTER TABLE users ADD COLUMN remind_at TEXT DEFAULT '18:30';
ALTER TABLE users ADD COLUMN tz TEXT;
ALTER TABLE users ADD COLUMN reminded_on TEXT;
