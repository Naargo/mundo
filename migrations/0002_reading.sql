-- Where each learner is in each story of a book: the next passage to show
-- (counting from 0). The latest updated_at is the story they're reading now.
CREATE TABLE reading (
  user_sub TEXT NOT NULL,
  lang TEXT NOT NULL,
  book TEXT NOT NULL,
  story TEXT NOT NULL,
  next INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_sub, lang, book, story)
) WITHOUT ROWID;

-- English for a passage, made once on the first learner's key who asks and
-- kept for everyone.
CREATE TABLE translations (
  book TEXT NOT NULL,
  story TEXT NOT NULL,
  n INTEGER NOT NULL,
  text TEXT NOT NULL,
  PRIMARY KEY (book, story, n)
) WITHOUT ROWID;
