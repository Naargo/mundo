-- The weekly check of the familiarity judge (worker/audit.ts): Opus rereads
-- a sample of a learner's week, corrects the evidence it disagrees with, and
-- the result is kept here.
CREATE TABLE audits (
  user_sub TEXT NOT NULL,
  lang TEXT NOT NULL,
  at INTEGER NOT NULL,
  checked INTEGER NOT NULL,
  changed INTEGER NOT NULL,
  agreement REAL,
  note TEXT,
  cost REAL NOT NULL DEFAULT 0
);
