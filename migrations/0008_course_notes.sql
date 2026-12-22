-- The learner's notes for each course's tutor (Settings > Courses), since a
-- note for one tutor ("less English") doesn't fit another. The old single
-- note (users.notes) is copied to every course they've written in.
CREATE TABLE course_notes (
  user_sub TEXT NOT NULL,
  lang TEXT NOT NULL,
  notes TEXT NOT NULL,
  PRIMARY KEY (user_sub, lang)
) WITHOUT ROWID;

INSERT INTO course_notes (user_sub, lang, notes)
SELECT DISTINCT m.user_sub, m.lang, u.notes
FROM messages m JOIN users u ON u.sub = m.user_sub
WHERE u.notes IS NOT NULL AND u.notes != '';
