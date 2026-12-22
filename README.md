# Languages

Three language courses, built one country at a time.

| Course | Where I built it | Live at |
| --- | --- | --- |
| Finer Bulgarian | Bansko, Bulgaria, summer 2026 | [bulgarian.finereli.com](https://bulgarian.finereli.com) |
| Finer Macedonian | Ohrid, North Macedonia, autumn 2026 | [macedonian.finereli.com](https://macedonian.finereli.com) |
| Finer Portuguese | Tábua, Portugal, winter 2026 | [portuguese.finereli.com](https://portuguese.finereli.com) |

Each one is a free web app you can install on your phone. You don't need an
account: your progress saves in the browser until you sign in.

## Why these exist

In 2025 my wife Yael, our two kids and I left Canada with everything we
owned in carry-on bags. Since then we've lived in Greece, got stuck in
Israel when a war closed the airspace, tried Corfu, and then spent the
summer of 2026 in Bulgaria.

I wanted to learn Bulgarian, and I wanted to learn it the way Language
Transfer teaches: you don't memorize phrases, you work out each sentence
from a few rules you understand, and the teacher keeps asking you to say
something new before you feel ready. Language Transfer has no Bulgarian
course. It's also audio only, and I needed to read signs, menus and
messages from the landlord.

So in our first week in Bulgaria I built one. I read Mihalis Eleftheriou's
[guidebook to the Thinking Method](https://www.languagetransfer.org/guidebook),
turned its principles into rules for writing lessons, and wrote a course with Claude Code. It runs on Cloudflare
and costs almost nothing to host.

The first version went wrong in an instructive way. After three modules I
noticed new words kept turning up before the course had taught them. A
human teacher would notice the blank face; an app doesn't. So I made every
lesson declare what it introduces and what it relies on, and wrote a
checker that refuses any exercise using a word or a rule the learner hasn't
met yet. That concept graph is what makes the courses cheap to build. Once
the graph exists, a model can write lessons against it and the checker
catches most of the mistakes.

In September we moved to Ohrid, in North Macedonia. Macedonian is close
enough to Bulgarian that I could fork the app, and far enough that the
course had to be rewritten from scratch: different letters, different
stress, different articles. I wrote a design brief of everything that
differs, rebuilt the concept graph, and had eight agents write the eight
modules in parallel from it. That took a day. Reviewing them took longer.

In December we landed in Portugal, in a village near Coimbra. Portuguese is
the first language in the series whose spelling doesn't tell you how it
sounds, at least not in Portugal, where people swallow half their vowels.
So the Portuguese course adds a new kind of exercise: the app says a phrase and you type
what you heard.

Pronunciation was the first thing I had to fix. A few lessons in, I
noticed the course spelled out *Portugal* the way an English speaker
would read it, when what I heard was closer to *poor-too-gau*. The model
had written every pronunciation by hand, and it was guessing. Now none
are written by hand: the course takes each word's European Portuguese
pronunciation from Wiktionary and turns it into English letters with one
fixed table, so the same sound is always spelled the same way. Later I
took even those out of the lessons: the voice does a better job than any
spelling, so a note now says what to listen for and you tap the word to
hear it. The table stayed, as a test that stops a lesson from using a
word with a sound we haven't talked about yet. It's also the point where I merged the three courses into
this repository, with a shared kit for building the next one.

I don't speak any of these languages well yet. That's the point. I learn
from the course, and when a lesson doesn't work for me, I fix the course.

## Credit

The way these courses teach comes from Mihalis Eleftheriou, who created
[Language Transfer](https://www.languagetransfer.org/) and the Thinking
Method. His courses are free, and so is
[The Thinking Method Guidebook](https://www.languagetransfer.org/guidebook),
his book for people who want to write courses of their own. If you like how
these apps teach, his audio courses are where it comes from.

The core idea is his: you learn a language by working each sentence out
from a few rules you understand, not by memorizing phrases, and a good
course never asks you to hold more than one new thought at a time. Two parts are mine. One is the adaptation to reading and writing:
teaching notes in place of a teacher's voice, typed answers graded
generously, Latin-to-Cyrillic typing, and the hear-it-type-it exercises.
The other is the concept graph: every lesson declares what it introduces
and what it depends on, and a checker enforces that order. That's what lets
me have a model write a course: when a lesson gets ahead of the learner,
the checker says so.

## How the courses teach

- **One thought at a time.** Each item adds a single new idea, and you use
  it right away in a sentence you build yourself.
- **You type every answer.** For Bulgarian and Macedonian you can type in
  Latin letters and they turn into Cyrillic as you go.
- **Every phrase has audio.** Tap any Bulgarian, Macedonian or Portuguese
  phrase to hear it.
- **Mistakes are graded kindly.** A missing accent or a small typo counts as
  "almost", and the app shows you the right spelling.
- **Notes for what you already know.** The Slavic courses have optional
  notes connecting the grammar to Hebrew and Russian, and Macedonian has
  notes for people who studied Bulgarian first.

## How it's built

- `kit/` - what every course shares: a React app, a Cloudflare Worker
  (Hono) with a D1 database for progress, Google sign-in through a shared
login service, text-to-speech
  through Azure or OpenAI, and the content checker. See
  [kit/README.md](kit/README.md) for how a course plugs in and how to start
  a new one.
- `courses/<language>/` - one course: its lessons, its concept graph, its
  language rules and branding, and a design brief explaining what makes the
  language hard for an English speaker and how the syllabus answers that.

```
npm install
npm run check   # typecheck the worker and every course
npm test        # run the content checker on every course
cd courses/portuguese && npm run dev
```

Each course deploys as its own Cloudflare Worker with `./deploy.sh`.

## Status

The Bulgarian and Macedonian courses are complete, with 8 modules each.
The Portuguese course has its first module,
on sounds, and I'm writing the rest as I learn.

## License

MIT, see `LICENSE`.
