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
- Focus (Settings > Tutor) is free text: a place (the grocery store) or a
  book (A Menina do Mar). It steers the words and situations, not the
  grammar order.
- One conversation per learner and language, compressed the way Slow
  Reader's companion timeline is (`worker/timeline.ts`): recent messages
  whole, older stretches summarized by Haiku in tiers of five. The
  summaries keep what the tutor needs to teach on: what was taught, what
  the learner owns, their mistakes, where things stand.
- `[[words]]` in a reply become buttons (`src/lib/markdown.ts`). A tap
  fetches `/api/say`, which calls the Portuguese course worker's
  `SpeechApi` entrypoint (`kit/src/worker/index.ts`) over a service
  binding: same Azure voice and cache as the course app.
- Models run on each learner's own OpenRouter key (connect or paste in
  Settings), like Slow Reader. Sonnet is the default; Haiku and Opus are
  there to compare.
- `POST /api/prompt` returns the request the tutor would get, without
  sending it.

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
