# Languages monorepo

Separate course apps (one deploy each) built from a shared kit, and
Mundo (`mundo/`), a chat tutor that teaches the languages from their
course briefs and graphs, and subjects that aren't languages (English
words and sentences) from its own; it has its own CLAUDE.md. Read
`README.md` for the layout and `kit/README.md` for how a course plugs into
the kit. Each course has its own CLAUDE.md and a design brief in
`courses/<language>/docs/`; read the brief before editing that course's
content.

## Rules

- Content bugs are fixed in the course. App, worker and validator bugs are
  fixed once in `kit/`, then checked against every course: run `npm run
  check` and `npm test` from the root before committing a kit change.
- Courses are not actively maintained once their learners move on, so a kit
  change must not quietly change an old course. If a change only makes sense
  for one course, put it behind a field in `kit/src/course.ts` with a
  default that keeps the other courses as they are.
- If a course diverges too far for that (its app needs to work differently,
  not just be configured differently), copy the kit into the course, point
  its aliases at the copy, and write down in the course's CLAUDE.md why it
  diverged and from which commit. Don't fork the kit for a single feature.
- D1 migrations stay per course: each live database tracks migrations by
  filename. New courses start from `kit/migrations/0001_schema.sql`.
- No paid features: Stripe, the paywall and the unlock page were removed
  on purpose.
- Ask before deploying any course or running a remote migration.

## Wording

Whenever you write or edit lesson content, app copy, a brief, a README or a
CLAUDE.md, run the writing skill (`.claude/skills/writing/SKILL.md`) over
what you wrote before you commit: read it against every rule and fix what
it catches. `npm test` checks the one rule a script can check (dashes in
lesson content); the rest needs reading. Use a single spaced hyphen, never
an em-dash or a double hyphen, in everything, code comments included.
