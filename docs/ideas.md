# Ideas

Things we've thought about and aren't building yet.

## A tutor instead of an app (December 2026)

While working through the Portuguese course, Eli wondered whether the app
is the wrong shape. Most of the trouble in module 1 came from forcing sound
through a written exercise format: respellings, then a gate to police them,
voice clips that cut off short words, and listening exercises that played
words he'd never seen.

The alternative is an AI tutor that holds a free-flowing conversation but
still follows the same concept graph (`src/content/concepts.ts`) and the
Thinking Method: one step at a time, the learner works things out, and the
tutor asks instead of telling. It would need:

- a way to hear any word or phrase (the TTS proxy we already have)
- accents, which the Android keyboard already types

Smaller versions of the same idea:

- **A companion inside the course app**: the lessons stay as they are, and
  a chat sits beside them for questions, extra practice and conversation.
- **SlowReader**: learn by reading a book in the language, with the
  reading companion for conversation and practice.

Eli's own caveat: he may be overthinking it.

**Being built (Dec 15, 2026):** Mundo, at mundo.finereli.com, in `mundo/`.
A chat tutor on Sonnet (Haiku and Opus to compare) with the brief as its
map, a focus setting (the grocery store, a book), tap-to-hear buttons in
the course voice, and Slow Reader's tiered compression for one long
conversation. See `mundo/CLAUDE.md`.
