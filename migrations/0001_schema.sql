-- One row per learner: their OpenRouter key, chosen model and language, what
-- they've asked the tutor to focus on, their own notes for it (added to the
-- prompt), and what they've spent (dollars, as OpenRouter reports it).
CREATE TABLE users (
  sub TEXT PRIMARY KEY,
  openrouter_key TEXT,
  model TEXT NOT NULL DEFAULT 'sonnet',
  lang TEXT NOT NULL DEFAULT 'pt',
  focus TEXT,
  notes TEXT,
  total_cost REAL NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
) WITHOUT ROWID;

-- The conversation, one per learner and language. seq counts from 0;
-- summaries refer to ranges of it. tz: the learner's zone when it was said.
CREATE TABLE messages (
  user_sub TEXT NOT NULL,
  lang TEXT NOT NULL,
  seq INTEGER NOT NULL,
  role TEXT NOT NULL, -- 'user' | 'assistant'
  content TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  tz TEXT,
  PRIMARY KEY (user_sub, lang, seq)
) WITHOUT ROWID;

-- Summaries in tiers: tier 0 is one stretch of messages, each tier above
-- combines five (worker/timeline.ts).
CREATE TABLE summaries (
  user_sub TEXT NOT NULL,
  lang TEXT NOT NULL,
  tier INTEGER NOT NULL,
  first_seq INTEGER NOT NULL,
  last_seq INTEGER NOT NULL,
  text TEXT NOT NULL,
  start_at INTEGER NOT NULL,
  end_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_sub, lang, tier, first_seq)
) WITHOUT ROWID;
