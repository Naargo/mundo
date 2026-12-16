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
  say "remember when you asked...". The record of what the learner knows
  is the familiarity layer below, since every roll-up wears a ledger down.
- Familiarity on the concept graph (`worker/graph.ts`, migration 0005).
  The plan is the Portuguese course's graph, plus Mundo's overlay
  (`graph/overlay.json`), plus words Haiku adds as learners meet them
  (`graph_nodes`, shared by everyone). After each reply the judge reads
  the learner's new messages: the form index (`worker/forms.ts`) finds the
  cells (a word crossed with the grammar that makes the form: comer ×
  past-er-ir for *comi*), and Haiku says for each whether they built it,
  echoed the tutor or got it wrong, which grammar the message shows on its
  own, and what Portuguese the graph lacks. Typos and missing accents count
  as built, and so does a "wrong" whose fix is the same word: Haiku files
  mistakes loosely, so the code checks it. Each judgement is a row in
  `evidence`, and levels are worked out when read (seen, echoed, built,
  solid on three separate days, fading after three weeks, shaky when one
  of the last three uses was wrong), so the rules can change without
  losing data. `GET /api/graph` judges anything pending and returns the
  learner's map. The tutor sees none of it yet, except near the end: once
  they've reached 80% of the trackable grammar (sounds, stress and
  cognates can't be seen in typing), the prompt says what's left, and Eli
  gets one email per learner (`worker/notify.ts`, pwa kit notify/;
  `ALERT_TO` secret) so he can extend the graph. Extending the grammar is
  Opus's job, by hand into the overlay and reviewed: in a test it placed
  new grammar better than Sonnet and knew Portugal's forms, while Haiku
  dropped *ter de*. Words are Haiku's: it got every form right.
- Sessions: a pause of 30 minutes draws a dated separator, and the tutor
  gets `<session minutes=...>` after the latest message. Somewhere past
  twenty minutes, at a natural stopping point, it says once, lightly, that
  this would be a good place to stop for today. The lessons are fun enough
  that people binge (Tom did), and more sticks when practice is spread
  out. It never makes a farewell speech: an earlier version said goodbye
  so firmly that coming back the same day felt like knocking again after
  leaving someone's house. A one-time "half an hour in" note in the app was
  tried and dropped: the tutor's nudge is enough.
- The daily reminder: a push notification at the learner's time
  (Settings > Daily reminder, default 18:30 in their time zone, taken from the
  app's requests), only on days they haven't written to the tutor yet. A
  cron every 15 minutes (`worker/reminders.ts` sendDue) has Haiku pick a
  word or phrase from the recent conversation, a notch easier than the
  newest or hardest thing, so it's recognized at a glance. The line is
  English with the Portuguese dropped in, until the conversation shows
  the learner reading whole sentences: a full Portuguese sentence on a
  lock screen looked scary to Eli even when he knew every word. The banner and
  Settings share this device's push state (`src/lib/reminder.svelte.ts`),
  read again whenever the app comes to the front. Push follows
  the pwa kit's push/ (`shared/lib/push.ts`, `shared/ui/PushBanner.svelte`,
  `public/push-sw.js`, `worker/web-push.ts`), with a user column in
  `push_subs`. Secrets `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`,
  `VAPID_SUBJECT`: never regenerate them, or every subscription stops.
- The asks, one at a time, after the learner's third message: the kit's
  InstallBanner in a browser, then PushBanner for the reminder.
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

## Roadmap

- Familiarity in the prompt: once Eli has looked at the tables, give the
  tutor the frontier (not yet reached, everything it needs reached) and
  what's shaky or fading, to weave into what comes next. Then claims: what
  a learner says they know goes in as a level below seen, to test.
- Threads: several conversations for one learner and language, each on
  its own topic (the café in one, a story in another), for variety. They
  share the learner's level and memory, so a word learned in one thread
  can come back in another; each keeps its own history and summaries.
- More books, and a page to read a whole story with the bookmark marked.
- Taking a photo of a sign and asking about it.
- Learners who already know some of the language. Yael knew a little
  and the start didn't fit her: the tutor needs to find out what they
  know, how well, and where it sits on the map, before it teaches from
  the beginning. That's placement: claims in the familiarity table, then
  probes that touch many cells at once.
- Comparison languages, after familiarity: the course apps' parallel
  notes (`cross-language.ts`: per concept and language, a relation of
  shared, false friend, divergent or absent, and a note), brought into
  the prompt. Brazilian Portuguese first, the closest parallel there is:
  much carries over, and *tu*, the vowels and Portugal's own words have to
  be relearned. Then Russian, for Eli: the unstressed vowels reduce in a
  similar way. We don't know how well a learner knows their other
  languages, so a parallel is offered as a question ("does this ring a
  bell from Russian?") until their answers show it helps.
- Prompt changes from Yael's conversation, to review: read the first
  message for what they already know (she wrote "Meu nome é" and got
  taught it); when they say what they want, ask what they'd like to say
  and teach that (her shopping list was ignored for a stress quiz);
  pronunciation as an occasional point, not a module; don't correct
  spelling that doesn't change the word; notice when attention drops.
  Tom's tutor also spelled sounds with English letters, which the prompt
  already says not to do.

## Commands

- `npm run deploy` - check, build and deploy (needs `CLOUDFLARE_API_TOKEN`)
- `npm run db:migrate` - D1 migrations on mundo-db (remote)
- Local: `npm run build`, `node test/fake-login.mjs`, `.dev.vars` with
  `LOGIN_ISSUER=http://localhost:8790` and `ALLOWED_EMAILS=eli@test.dev`,
  `npx wrangler dev`. The voice binding isn't connected locally unless you
  add `"remote": true` to it in a copy of wrangler.jsonc.
- `node scripts/icons.mjs` (with `NODE_PATH=$(npm root -g)`) renders the
  icons from `public/icon.svg`, and the notification badge.
- `bash scripts/icons.sh <name>...` (pwa kit icons/) writes the Material
  Symbols the kit banners use to `src/lib/icons.ts`; move it to
  `shared/lib/icons.ts`, where `shared/ui/Icon.svelte` looks.
- The graph experiments (`scripts/graph/`, `graph/overlay.json`): `node
  --experimental-strip-types scripts/graph/index.mts > index.json` writes
  the form index (`worker/forms.ts`: every form in the course graph plus
  Mundo's overlay, mapped to its word × grammar cells); `tag.py` tags the
  learners' messages with cells and lists what the graph misses;
  `extend.py` has a model write new nodes and checks them (ids, keys,
  hunspell pt_PT). Both need `pip install wordfreq`; extend.py needs
  `OPENROUTER_API_TOKEN`.
- Local cron: `npx wrangler dev --test-scheduled`, then
  `curl "localhost:8787/cdn-cgi/handler/scheduled?cron=*/15+*+*+*+*"`.

## Setup

Worker `mundo`, D1 `mundo-db`. Secret `ALLOWED_EMAILS` (comma-separated)
lists who may sign in.

## Wording

Run the writing skill (`../.claude/skills/writing/SKILL.md`) over the
prompt and any app copy you change.
