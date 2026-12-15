# Mundo

A language tutor you chat with, at mundo.finereli.com. It teaches European
Portuguese by the Thinking Method: the tutor hands over one piece at a
time and asks the learner to build sentences they haven't seen, from the
very beginning. It's the experiment in `../docs/ideas.md`, built in
December 2026 after the Portuguese course app felt like it wasn't making
Eli think.

Svelte 5 PWA on the pwa kit (shell, login, settings, updates in
`shared/`, copied from Slow Reader with their `pwa-kit` headers), and a
Worker for `/api/*`. Not part of the root npm workspaces: it has its own
`node_modules`.

## How it works

- The prompt is `worker/prompt.ts`: defaults with reasons, not rules.
  Eli wants it loose enough for the model to teach in its own way, and
  adjusts it as he goes. Change a reason before adding a rule. The
  learner's own notes (Settings > Tutor) go at the end and override it.
- The language map in the prompt is sections 1 and 2 of the course
  brief, `../courses/portuguese/docs/portuguese-brief.md`, imported as
  text (wrangler `rules`, `worker/languages.ts`). Editing the brief changes
  the tutor at the next deploy.
- The topic lives in the conversation, not in Settings: at the start the
  tutor asks what the learner wants to talk about (the café, the grocery
  store, reading signs, or a story) and offers it again whenever they ask,
  or when it notices they might be ready for something new. The ...
  menu at the bottom left, under the input box, has Change topic, so a
  new learner can see that switching is possible: a popup with the topics
  (or something else, typed) that sends "Let's switch topic: Reading
  signs.".
- `{{choose: a | b}}` as the last line of a reply shows buttons under it
  (only on the latest reply); a tap sends the option as the learner's
  message.
- Reading together: `books/contos.json` is Contos para a Infância (Guerra
  Junqueiro, 1877, Project Gutenberg 16429), 43 stories in passages of a
  few sentences. The tutor writes `{{read story-id}}`, `{{read story-id
  5}}` or `{{next}}`, and the worker swaps the marker for a `<passage>`
  block as the reply streams (`worker/books.ts`), so the text is never
  misquoted, and moves the learner's bookmark (table `reading`). The app
  shows the block as a card (`src/components/Passage.svelte`): tap a
  sentence to hear it, open the English (written by Haiku the first
  time anyone asks for a passage, then kept in `translations` for
  everyone). After the
  learner's message the tutor gets `<reading>` with the passage `{{next}}`
  would show.
- The book's spelling is modernized (`scripts/book/`): fixed rules, then
  respellings checked against the hunspell pt_PT dictionary, then a hand
  map, `words.tsv`, for what the dictionary gets wrong, including old
  words that are also modern words (*ultimo*, a verb, for *último*). The
  words and grammar stay 1877, and the prompt tells the tutor to say so
  when an old form comes up. Only public-domain texts: an old Portuguese
  original, or a translation whose translator died more than 70 years
  ago.
- One conversation per learner and language, compressed the way Slow
  Reader's companion timeline is (`worker/timeline.ts`): recent messages
  whole (about 100,000 characters, roughly a week), older stretches
  summarized by Haiku in tiers of five. The summaries tell the story of
  the conversation, tangents and questions included, not a ledger of what
  was learned: Eli learns by asking why, and the tutor should be able to
  say "remember when you asked...". A record of what the learner knows
  belongs in memory, edited in place, since every roll-up wears a ledger
  down (not built yet).
- The tutor talks about the language, never about time: no session clock,
  no suggestions to stop, no goodbyes of its own. An earlier version
  suggested ending after twenty minutes, and a goodbye made coming back
  the same day feel like knocking again after leaving someone's house. A
  pause of 30 minutes still draws a dated separator in the app, to find
  your way back through the history.
- Pacing is the app's job: the first time someone spends half an hour
  actually using the app in one sitting (typing, tapping, scrolling, with
  the app on screen), a note says a little every day beats a lot at once,
  and never shows again (`src/lib/engagement.svelte.ts`).
- The word list (icon at the top right): every `[[...]]` the tutor wrote,
  in the order it first came up, by day, with English that Haiku writes in
  batches from the message each came from (`worker/words.ts`, table
  `words`, filled after each reply and when the list opens).
- The tutor meets the learner's mood (a little excitement when they're
  excited, warmth when they struggle). Eli wants this as the smallest
  nudge: too much reads as fake.
- `[[words]]` in a reply become buttons (`src/lib/markdown.ts`). A tap
  fetches `/api/say`, which calls the Portuguese course worker's
  `SpeechApi` entrypoint (`kit/src/worker/index.ts`) over a service
  binding: same Azure voice and cache as the course app.
- Models run on each learner's own OpenRouter key (connect or paste in
  Settings), like Slow Reader. Sonnet is the default; Haiku and Opus are
  there to compare.
- `POST /api/prompt` returns the request the tutor would get, without
  sending it.
- `GET /api/translate?story=&n=` returns the English for a passage.

## Commands

- `npm run deploy` - check, build and deploy (needs `CLOUDFLARE_API_TOKEN`)
- `npm run db:migrate` - D1 migrations on mundo-db (remote)
- Local: `npm run build`, `node test/fake-login.mjs`, `.dev.vars` with
  `LOGIN_ISSUER=http://localhost:8790` and `ALLOWED_EMAILS=eli@test.dev`,
  `npx wrangler dev`. The voice binding isn't connected locally unless you
  add `"remote": true` to it in a copy of wrangler.jsonc.
- `node scripts/icons.mjs` (with `NODE_PATH=$(npm root -g)`) renders the
  icons from `public/icon.svg`.

## Setup

Worker `mundo`, D1 `mundo-db`. Secret `ALLOWED_EMAILS` (comma-separated)
lists who may sign in; add Yael and Tom there.

## Wording

Run the writing skill (`../.claude/skills/writing/SKILL.md`) over the
prompt and any app copy you change.
