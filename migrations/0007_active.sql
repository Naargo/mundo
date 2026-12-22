-- The courses a learner keeps in the menu, as a JSON list of codes. NULL
-- means just the one in users.lang, the course they had open last.
ALTER TABLE users ADD COLUMN active TEXT;
