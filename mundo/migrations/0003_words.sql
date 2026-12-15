-- The words and phrases the tutor gave a learner to hear ([[...]] in its
-- replies), in the order they first came up, with English for the word
-- list. key: the text in lower case, without end punctuation.
CREATE TABLE words (
  user_sub TEXT NOT NULL,
  lang TEXT NOT NULL,
  key TEXT NOT NULL,
  text TEXT NOT NULL,
  en TEXT,
  first_seq INTEGER NOT NULL,
  ord INTEGER NOT NULL, -- place within that message
  created_at INTEGER NOT NULL, -- when the message came
  PRIMARY KEY (user_sub, lang, key)
) WITHOUT ROWID;
