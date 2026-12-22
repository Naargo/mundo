-- Familiarity on the concept graph (worker/graph.ts). Levels aren't stored:
-- they're worked out from the evidence when read, so the rules can change
-- without losing anything.

-- Words Haiku added to the course graph as learners met them (a node in the
-- course's schema, as JSON). Shared by every learner of the language.
CREATE TABLE graph_nodes (
  lang TEXT NOT NULL,
  id TEXT NOT NULL,
  node TEXT NOT NULL,
  added_at INTEGER NOT NULL,
  PRIMARY KEY (lang, id)
);

-- One row per judged use of a cell: a word crossed with the grammar that
-- makes the form (comer x past-er-ir), or a grammar concept seen on its own
-- (key 'grammar'). kind: built, echo, wrong, shown (the tutor gave it to
-- hear). day is the learner's local date, for the floor rule.
CREATE TABLE evidence (
  user_sub TEXT NOT NULL,
  lang TEXT NOT NULL,
  seq INTEGER NOT NULL,
  concept TEXT NOT NULL,
  key TEXT NOT NULL,
  kind TEXT NOT NULL,
  form TEXT,
  fix TEXT,
  day TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX evidence_cell ON evidence (user_sub, lang, concept, key);

-- How far the judge has read, and when Eli was told this learner is near the
-- end of the map.
CREATE TABLE graph_progress (
  user_sub TEXT NOT NULL,
  lang TEXT NOT NULL,
  judged_seq INTEGER NOT NULL DEFAULT 0,
  alerted_at INTEGER,
  PRIMARY KEY (user_sub, lang)
);
