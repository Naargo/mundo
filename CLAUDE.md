# Mundo

A tutor you chat with, at mundo.finereli.com. It teaches by the Thinking
Method: the tutor hands over one piece at a time and asks the learner to
work out what they haven't been told. It started as a language tutor
(European Portuguese and Macedonian: build sentences you haven't seen,
from the very beginning), the experiment in `docs/ideas.md`, built in
December 2026 after the Portuguese course app (since retired) felt like it wasn't making
Eli think. Since then it also teaches subjects that aren't languages,
anything a learner can work out by thinking and that we can lay out as a
graph of concepts: English spelling, English grammar and math so far.

Svelte 5 PWA on the pwa kit (shell, login, settings, updates in
`shared/`, copied from Slow Reader with their `pwa-kit` headers), and a
Worker for `/api/*`. Open source under MIT (`LICENSE`). This repo used
to hold the course apps Mundo replaced, as `finereli/languages`; they
were retired in December 2026, and their data is archived in the private
R2 bucket `course-archive`.

## Why it should work

People forget. Ebbinghaus measured it in the 1880s, and every spaced
repetition system since (SuperMemo, the FSRS scheduler in Anki) models it
the same way: each idea has a stability, about how long until you're
likely to lose it, and each recall just before that point multiplies the
stability by two or three, while a lapse knocks it back. So an idea needs
five or six well-timed reviews to hold for months, and reviews, not new
material, fill most of a learner's time. In a session of T minutes, with
a minutes to learn a new idea, k reviews per idea and b minutes per
review, the number of new ideas a session can carry is about

    n = T / (a + k·b)

With flashcards b is fixed, since every review is a card of its own: at
20 minutes a session, 4 minutes to learn an idea and six reviews of 45
seconds, that's about two new ideas a day. Aiming to remember more of
them costs more: at 95% you review all the time, at 70%
you relearn what you forgot, and the cost per idea kept is lowest
somewhere around 85%.

When the ideas form a graph, a review doesn't need a card of its own.
Using an idea uses what it rests on: a sentence in the Portuguese past
tense also uses the verb, the dropped pronoun and the article, and
solving \(3x + 2 = 11\) also uses inverse operations and arithmetic. If
the tutor builds the day's new material out of the ideas that are due,
most reviews happen inside it, b falls toward zero, and n grows toward
T / a. The more connected an idea is, the more of its reviews come for
free, so the gain grows with the size and density of what a learner
knows: a third language reviews the ideas of the first two, and physics
reviews algebra. Since given enough subjects nearly everything connects
to something, the gain should keep growing.

The idea isn't new in itself. Language Transfer's Thinking Method builds
every sentence from what came before. In knowledge space theory (Doignon
and Falmagne, 1985), the basis of ALEKS, a subject is a graph of what
rests on what, and Math Academy credits a topic's prerequisites when a
learner practises the topic, which they call fractional implicit
repetition. What kept it rare is the graph: someone had to understand a
subject well enough to lay out its ideas and how they depend on each
other, and doing that by hand takes years for school math alone, and
lifetimes for everything. A language model has those relations for most
of what people know, well enough to draft a brief and a graph for a new
subject in an afternoon, and a tutor that writes the material as it
goes can weave in whatever is due. Mundo is a bet that the two together
make learning by thinking much faster than memorizing, for anything that
can be laid out as a graph of ideas.

Nobody has measured it yet, and two things could break it. A review
inside new material still has to make the learner retrieve the idea: building a
sentence that needs it counts, reading it in the tutor's sentence
doesn't. And the graphs a model drafts have mistakes nobody has
reviewed. Mundo records every use of every idea (the evidence below), so
it can check both: whether ideas reviewed only inside new material last
as long as ideas practised on their own, and how many new ideas a
session carries before they stop settling. In December 2026 they stopped
settling at ten in a day: a learner built ten grammar ideas for the first
time on one day, and three days later most of their mistakes were on
those ten.

## How it works

- The prompt is `worker/prompt.ts`, written the way you'd brief a human
  tutor you trust with initiative inside a framework: intent first (WHAT
  WE'RE AFTER: they build what they've never heard, from parts not
  phrases; they leave each sitting capable and wanting to come back,
  ending on a high; a person teaching a person, with praise in proportion),
  then defaults and examples clearly offered as examples, and few strict
  rules. Strong models judge well but follow prompts to the letter: "past
  twenty minutes" kept the tutor from suggesting a stop at a perfect
  moment 19 minutes in, and "hand over the tool" let it hand over *tenho
  fome* whole. When a reply feels off, sharpen the intent or add an
  example before adding a rule. Feedback tends to arrive one incident at
  a time, and a patch per incident turns the prompt into a checklist: in
  December 2026 the subject prompt had grown to fourteen commands, two of
  them citing a single lesson, and its reminder after every message was
  three restrictions. A review folded them into the principle each one
  served ("make every question easy to take in", "their questions come
  first", "mark the turns"), said outright that it's a conversation, not a
  quiz, and made the reminder an intent. Do that review again whenever
  patches pile up. Sound
  stays in every step (European Portuguese swallows so much that reading
  isn't hearing). When a learner asks for something, the tutor bends the
  plan to it but doesn't drop it, and explains the method and asks for a
  little patience when the fundamentals have to come first: Eli doesn't
  want it agreeing its way out of the plan. Learners who know some already
  get a few sentences that need several pieces at once, rather than
  lesson one. A missing accent gets a word in passing (Eli doesn't want
  sloppy spelling to set in); other typos are let go. After a mistake
  the tutor asks for the whole sentence again, since saying it whole puts
  the fix among the other pieces and uses each once more, and it says so
  until it has told them once: a learner found retyping a sentence that
  was nearly right annoying when nobody said why (December 2026).
  Eli wants it loose enough for the model to teach in its own way, and
  adjusts it as he goes. Change a reason before adding a rule. The
  method itself carries its reason (December 2026): what a learner works
  out is theirs, it sticks and they can rebuild it, so it holds only
  while they have what they need to work it out; when they're lost, ask
  how the system works, or the answer is history, the tutor explains
  plainly and then gives them something to do with it. Before, the
  prompt said "the heart of the method is one move, repeated" and the
  line after every message said "let them find what you could have told
  them", and a spelling tutor kept asking a lost learner questions with
  any brief; in a replay with the reason, it explained. The
  learner's own notes for each course (Settings > Courses > the course,
  table `course_notes`, migration 0008) go at the end and override it.
- Briefs are stance only (December 2026). A course's brief
  (`subjects/<code>/brief.md`) holds what the course is for, its angle
  and what's in and out, each with its reason: the opinions a strong
  model wouldn't hold on its own. The test for every line is whether
  Sonnet would do it anyway; if so, it goes. So no subject knowledge
  (Sonnet knows phonics and Latin roots better than we wrote them up),
  nothing about particular learners (that's for the conversation to find
  out, and later for memory), and no method: how to teach is said once,
  in the prompt, and a method line in a brief turns its default into a
  rule. The spelling brief had three such lines ("we show them a few
  words they know, and they find it", "let them find the exception"),
  and in December 2026 its tutor kept asking a learner questions after
  they said they were lost, until they asked it to stop. A replay of
  that session with the old brief, a stance-only one and none found the
  brief changed little (the stance one answered "which comes first?"
  where the others set another puzzle), so the briefs were cut: spelling
  from 990 words to 330, grammar from 745 to 430, math lightly, since
  it was already mostly stance and working. The language briefs are
  next: they're the old apps' course designs, five thousand words for
  Portuguese, and they wait until the new pace has had a few sessions,
  so the two changes can be told apart. To test a prompt or brief change,
  replay a real conversation: cut it at the turns that went wrong, build
  the tutor's request with each version (`subjectPrompt`, `reminder`),
  and read the replies side by side (`scripts/replay/`).
- Courses: everything Mundo teaches is a course (`worker/courses.ts`),
  either a language (`worker/languages.ts`) or a subject
  (`worker/subjects.ts`). Each has its own conversation, map and evidence,
  keyed by its code in the `lang` column everywhere. A learner can keep
  several in the menu at once (`users.active`, migration 0007); each is a
  drawer entry that opens `#/c/<code>`, with when they last wrote in it
  underneath (3 hours ago, yesterday; the kit Drawer's `note`), since
  learners keep several going at once and pick the one that has waited.
  A green check (`done`) marks a course finished today, by Done for
  today or the tutor's `{{end}}` (`studiedToday` in `src/lib/ago.ts`). Ten minutes of messages
  counted too at first, but a session marked done was the plainer sign. Settings > Courses lists the
  installed ones, each with its own page (open it, notes for its tutor, in
  the menu or not, start over), and an Add a course button for the rest.
  Starting over lives there on purpose: it's rare, close to a debugging
  tool. `users.lang` is the one open last. A switch shows at once:
  the app keeps each conversation it has loaded and shows it while it
  refreshes, or the loading dots, and every chat request names its course
  (`?c=`), so it never waits for the switch to be saved. Every switch lands
  on the latest message. A course can have a short name for the title bar
  (Portuguese).
- Subjects: a learner who already half knows the answers (a native speaker
  learning grammar) needs a different tutor and a different judge. The
  prompt is `subjectPrompt` in `worker/prompt.ts`: the same intent, but the
  move is to put a case in front of them that they can settle with what
  they know (their ear, their eye), ask them to notice, predict or explain,
  and give the idea its name only after they've found it. Each subject has
  a brief and a staged graph in `subjects/<code>/` (`brief.md`,
  `graph.json`): the stages with a teaching note on each concept, rendered
  into the prompt as the map. The judge (`SUBJECT_JUDGE` in
  `worker/graph.ts`) has no forms to find: Sonnet reads each message against
  the concept list and files built, echo or wrong per concept, with a quote
  and a fix. Every sentence a learner writes uses grammar, so it counts only
  what they do on purpose, and it's told that a wrong "built" is worse than
  a missing row. In a simulated session it was still a little generous
  (credit for a vague remark); the Monday audit has a subject version too.
  It was Haiku until the first math lesson (December 2026), where 5 of its
  14 rows were wrong: a right 8 × 50 filed as wrong, slips under the wrong
  concept, a tapped button taken as an answer. Now it's Sonnet, and it
  skips messages the learner didn't write (a tapped choice, Done for
  today and the app's other messages).
  A subject can have a voice (English spelling has a Canadian one,
  en-CA-LiamNeural, on the same Azure key): native speakers often can't
  hear stress or a weakened vowel in their own heads, so the tutor plays
  the word, in a little context when the stress depends on its job ([[a
  record]], [[to record]]). Subjects have no word list, typing or book.
  The first lessons (December 2026) were hard and tiring:
  the tutor climbed to a harder idea after every right answer, because the
  prompt said "make it harder as it lands". Now it lets each idea settle
  with a few easy uses before the next, and suggests stopping after ten or
  fifteen minutes. Sonnet also wrote "the loud beat" (copying the tool's
  own wording) and gave letters things to do ("the e sits between"), so
  both prompts have a short HOW YOU WRITE, from the writing skill: people
  act, and a name once learned stays the name. `{{mark: ec[o]nomy}}`
  highlights letters in a word, mid-sentence.
  Don't show the answer: the language tutors' reminder always said so, and
  the subjects' didn't. In a young learner's second spelling lesson (December 2026) the
  tutor asked which letter goes in *preparation* while highlighting it,
  prep[a]ration, and its play buttons showed each word whole, so most of
  their answers were a letter read off the screen. Now the subject reminder
  says it too, `{{mark: hum[_]n}}` draws a highlighted underscore where a letter goes,
  and `[[?human]]` plays a word without showing it: the button says *the
  word*, or the tutor's own label (`[[?cabin | first word]]`), since a
  bare speaker looked lost. Marked letters are just green (blue is for
  controls), and a marked word is still a word: "the *w* in co[w]", since
  the tutor once wrote "the co[w] is part of the vowel", copying our own
  example. An answered split stays as faded tiles.
  Why learn it: our first learners came to understand the system under what they
  already do (the grammar stage of a classical education), not to fix a
  spelling problem, so "How it all works" is the first choice in both
  English courses (renamed from words and sentences to spelling and
  grammar, the classical names; the codes `en-words` and `en-sentences`
  stay, since every table is keyed by them) and the tutor treats a particular problem as a way in.
  The briefs say why it pays off, for when a learner asks (one did: they
  learn words from reading).
- Widgets: everything the tutor can put in a message that the app draws as
  more than text has one entry in `src/lib/widgets.ts`, read by both sides:
  its marker, its instructions for the tutor, and how the judge reads the
  learner's answer. The worker builds the prompt's WIDGETS section (and
  the languages' BUTTONS FOR CHOICES) and the judge's and audit's notes
  from it, and the app builds its parser from it. Each course lists the
  widgets it uses (`widgets` in `worker/languages.ts`,
  `worker/subjects.ts`); a subject's `writing` keeps only its own
  conventions. The pattern for every widget: the tutor writes a marker,
  the app draws it, whatever the learner does comes back as an ordinary
  message, only the latest reply's widget is live, and the app never
  grades. A new widget is an entry there, a component, and its name in the
  courses that use it: this is how Mundo fits new kinds of content (a
  number line for math, a keyboard for music). The app's own messages
  (Done for today, a {{choose}} tap) match however they're punctuated
  (`same`): the tutor's own Done for today button once sent it without
  the full stop, and the session didn't end.
- The app guide (`docs/app-guide.md`): what the learner sees and can do,
  written for the tutor, which reads it with the `app_guide` tool when
  they ask about the app (`worker/guide.ts`, the pwa kit's `guide` item,
  promoted from here; `worker/model.ts` runs tool calls mid-stream).
  Before it, the tutor told Eli to use the "... menu" after the button
  had become +, because the prompt still described the old one. A reply that used it is saved with a `<used tool="app_guide"/>`
  line the app hides, so next turn the tutor knows it read the guide and
  doesn't recheck. Keep the guide current: whenever you change what the
  learner sees, change the guide in the same commit.
- Sentences to tap (`src/lib/sentence.ts`, `src/components/Sentence.svelte`).
  Typing "old is an adjective" on a phone gets in the way of the thinking,
  so the tutor can write a tool on a line of its own and the app draws it
  as words to tap: `{{pick: adjectives | The old dog barked.}}` (tap the
  words), `{{bracket: subject, predicate | My sister broke it.}}` (tap the
  first and last word of a group, then pick its label), `{{split:
  syllables | rabbit robot}}` (tap the bar between two letters; the
  letters do nothing, so a tap that misses changes nothing; tapping the
  last letter of a syllable was tried and felt wrong to Eli), and `{{stress: rab|bit e|con|o|my}}` (words already
  split, tap the stressed syllable). Splitting and stress are two ideas,
  so the tutor asks about them separately at first; once both come easily,
  `{{split: syllables, stress | economic}}` asks for both in two steps. Only the latest reply's tool is live. Send posts the
  answer as a `{{show: ...}}` line (`*old*` picked, `[My sister](subject)`
  a group, `rab|bit` a split, `^` before the stressed syllable), plus anything typed
  in the box; the learner's bubble draws it again, and the tutor writes
  `{{show: ...}}` itself to show a correction. The app never grades: the
  tutor reads the answer like anything typed, and the judge and the audit
  are told the notation (from the widget registry above). In tests the tutor used them
  unprompted (*rabbit* against *robot* to split) and handled a wrong pick
  well (one word off, one missing, a test to run, the sentence again).
  Brackets don't nest yet, and there's no mode for labelling every word.
  `{{blanks: I ___ this music. | It was an ___ concert.}}` (`Blanks.svelte`)
  puts a box in each gap, so a learner types only the missing words: in a
  spelling lesson (December 2026) the tutor wrote gaps as underscores and
  a learner had to type three sentences on a phone to give three words.
  It answers with the same marker and their words in stars, like the
  graphs, and the boxes have autocorrect off, since in a spelling lesson
  it would answer for them. The languages have it too, for drilling forms
  (a verb's endings), with Latin letters turned into Cyrillic for
  Macedonian, and the tutor judges when a sentence should be built whole
  instead, since building it is most of the practice there.
  Other pictures go in ``` blocks, which the app sets in a fixed-width font,
  and a run of three underscores is a blank (*the ___ dog*), not italics.
  English spelling (`en-words`, 45 concepts: syllables, stress, spelling
  patterns, the rules for endings, word parts, Latin and Greek roots,
  borrowed words) and English grammar (`en-sentences`, 66 concepts: from subject and verb to clauses,
  punctuation and writing) were written by Opus for a home-schooled learner's language arts
  (The Core's grammar stage), and the learners correct them by using
  them: nobody reviewed them first.
- Math (`math`, 64 concepts in ten stages, `subjects/math/`): from
  fractions to algebra, functions and logarithms, for learners who know
  the four operations. Earlier math comes alongside learning to read, and
  a chat doesn't suit it. Geometry and trigonometry rest on other ideas
  and will be a course of their own. The brief's choices, from Eli: every
  rule is derived from a situation (two omelets for three people before
  \(\frac{2}{3}\), "how many halves fit in 3?" before dividing
  fractions); mental math runs through every stage instead of the long
  paper methods (splitting, rounding and fixing, estimating first, later
  squares and a few logarithms, as in Feynman's book); nothing is skipped,
  since a learner who knows something gets through it in a few answers;
  and most ideas arrive inside a problem about money, cooking or physics,
  with the bit of physics or economics a problem needs explained on the
  spot. Recall of times tables past ten is practice spread over days,
  which a chat isn't good at, so the tutor teaches ways to work them out
  and recall is practised elsewhere. Math is written in LaTeX between
  `\(` and `\)` (inline) or `\[` and `\]` (on its own line), never `$`,
  which is money; the `math` widget tells the tutor, and KaTeX draws it in
  both sides' bubbles (`lib/markdown.ts`, loaded only for a course with
  `math: true`). The learner's box for such a course is `MathBox.svelte`
  over `lib/mathedit.ts`, written from scratch: a ∑ button switches math
  on and off at the cursor, so text and math mix in one box; / makes the
  number, letter or bracketed group just typed the top of a fraction, ^
  starts a power, a space or → steps out, two spaces in a row step out of
  math (Eli's habit; a keyboard that turns two spaces into ". " or ", "
  counts too), and sqrt, pi, sin and a few Greek names become symbols.
  Only ∑ starts math. It stops by itself: a space then a word, after
  something that ends an expression (a number, a letter, a bracket, a
  fraction), goes back to text, and after an operator it stays math, so
  "x + y" works with spaces. Math that started by itself (a number, or
  x^) was tried and dropped: it covered only some cases, and the rest
  meant turning text already typed into a formula after the fact.
  Two hidden fields take the keyboard (a phone only opens one for a real
  field). In text, one holds the message's text, each run of math as one
  character, so autocorrect and suggestions work and whatever they change
  comes back into the message; in math, the other has autocorrect off and
  every change in it becomes typing or backspaces. The first version had
  no autocorrect at all, and Eli found text hard to write without it. A row of keys (← →, fraction, power,
  root, brackets, × ÷ − =, π) shows while math is on, since a phone's
  letter keyboard hides / and ^. On a computer the box moves and selects
  like any other: in text the hidden field does it, with the computer's own
  keys, and ours follows its selection (so the field mustn't wrap: at 2px
  wide, Home went back one letter); in math we do it (`move`, `sel` in
  `mathedit.ts`). Copying takes math along as `\(` `\)`. A draft or a message that failed to send
  comes back into the box from its LaTeX. A MathLive panel over the
  keyboard was tried first, and Eli found it clunky: he wanted the math in
  the box itself, and one line, not several. The judge files an
  arithmetic slip inside a right method as built for the idea and wrong
  on the arithmetic, and doesn't count a right answer that could be a
  guess.
- A problem in a card: `{{problem}}` and `{{/problem}}`, each on a line
  of its own, put the whole problem between them (the situation and the
  question) in a bordered card, so it stands out from the explanation and
  praise around it, which is where a question used to get lost. It's two
  lines rather than one marker because a problem's math has braces the
  one-line markers can't hold. There's nothing to tap: they answer in the
  box as usual. While the reply streams, the card fills as it comes. Not
  in any course's `widgets` yet.
- Pictures of numbers for math (`src/lib/plot.ts`, `NumberLine.svelte`,
  `Graph.svelte`): `{{numberline: 0..2 by 1/4 | 1/2; A: 5/4}}` draws a
  number line with a tick every quarter and its points, and `{{graph:
  -5..5 | y = 2x + 1; P: (1, 3)}}` a grid with curves and points (`x
  0..10, y 0..100 by 10` for different axes, `x = 3` for an upright
  line). A point shows its value and a curve its equation, unless the
  tutor gives it a name to ask what it is. The number line labels only
  whole numbers and its ends, so a learner finds 3/4 by counting
  quarters. Fractions are exact (`Q`), so 0..2 by 1/4 lands on 3/4 and
  not 0.7500001, and they're drawn stacked. Graphs are read by hover and
  tap, since a phone has no hover: on a computer, pointing at a spot
  shows its value (a point, a spot on a curve, or where grid lines
  cross); on a phone, a tap shows it, and a finger sliding sideways runs
  along the curve (`touch-action: pan-y`, so the chat still scrolls). A
  tap also drops the spot into the box as a chip
  (`lib/picked.svelte.ts`), on any graph in the conversation: a bare
  send is an answer, and anything typed with it is a question ("why is
  it flat here?"). The app never has to know which, and a small screen
  needs no extra buttons. The message is the marker without its task,
  the learner's spots in stars, then their words (`{{graph: -2..4 | y =
  x^2 - 2x; *(1, -1)*}}` and "why is it flat here?"), and their bubble
  draws it again. A task in front (`Plot (2, -1)`) makes the latest one
  a place to put points, and then the points they place show no
  coordinates, since reading them off is the task; when the tutor names
  a point or a curve (A, f), its value stays hidden, and a number line
  shows a tick's value only where it's labelled. Spots on a curve snap
  to a grid line when they're close, and round to a tenth of a step
  otherwise. A pinned graph, kept on screen as the conversation moves
  on, may come later: a graph lasts longer than other widgets. Curves
  are plain expressions (2x + 1, x^2 - 3, (x+1)(x-2), 1/x, sqrt(x), 2^x,
  3sin(x)), which a small parser turns into functions; the app never
  runs the tutor's text as code. Both are in the widget registry (`plot:
  true`, which tells the app's parser to draw the learner's answer again
  and the judge that it comes back as its own marker, not a `{{show}}`
  line) and the math course's `widgets`. A contributor wrote the
  pictures (PR #1); the hover, the tap and the chips came after, in
  December 2026.
- Languages: `worker/languages.ts` has everything that differs between
  them: the map, the concept graph, the parallels, the learner line, the
  examples in the tutor's and the judge's prompts, the voice, and Latin to
  Cyrillic typing. Each language's own material is in `languages/<code>/`:
  its brief, its concept graph (`concepts.ts`) and, for Macedonian and
  Bulgarian, its notes on other languages (`cross-language.ts`). They came
  from the course apps that Mundo replaced (December 2026), which used to
  sit in this repo. Bulgarian isn't in yet: it has a graph but no brief,
  and the brief is the tutor's map. `docs/course-writing-principles.md`
  and `docs/concept-graph-design.md` came from the same apps' kit: how
  those courses were written, and how their graphs were designed.
- The language map in the prompt is sections 1 and 2 of the course
  brief (`languages/pt/brief.md`, `languages/mk/brief.md`), imported as text
  (wrangler `rules`). Editing a brief changes the tutor at the next deploy.
  The Macedonian brief describes Macedonian against Bulgarian, since that
  course was adapted from the Bulgarian one, so the prompt says the
  learner is an English speaker and Bulgarian comes in only if they know it.
- Macedonian is typed in Latin letters that turn into Cyrillic as you go
  (`src/lib/translit.ts`, ported from the course kit's `check.ts`, with
  the course's spec: gj for ѓ, kj for ќ, dzh for џ). In a chat the learner
  writes English too, so the абв button under the box turns it off, per
  language, on that device. The tutor tells them about the button the
  first time they type Macedonian, and reads Latin letters as the Cyrillic
  they stand for, and so does the judge.
- The topic lives in the conversation, not in Settings: at the start the
  tutor asks what the learner wants to talk about (the café, the grocery
  store, reading signs, or a story) and offers it again whenever they ask,
  or when it notices they might be ready for something new. The +
  menu at the bottom left, under the input box, has Change topic, so a
  new learner can see that switching is possible, and Done for today
  (Sessions below). Change topic opens a popup with the topics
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
  Every new summary moves the start of the whole messages, so they're all
  written to the prompt cache again (about $0.11 at full size). The cache
  lasts an hour, so the 15-minute cron compresses a conversation once it
  has been quiet that long (`compressIdle`), when the next message would
  rewrite everything anyway. After a reply Mundo compresses only past
  160,000 characters, for a session that never pauses. Each summary is a
  block of its own in the request, so the older ones still come from the
  cache when one is added. Every reply logs a `usage` line to Workers
  Logs: `in`, how much of it was `cached` and `written`, `out` and `cost`.
- Familiarity on the concept graph (`worker/graph.ts`, migration 0005).
  The plan is the course's graph (for Portuguese, plus Mundo's overlay,
  `graph/overlay.json`), plus words Haiku adds as learners meet them
  (`graph_nodes`, shared by everyone). After each reply the judge reads
  the learner's new messages: the form index (`worker/forms.ts`) finds the
  cells (a word crossed with the grammar that makes the form: comer ×
  past-er-ir for *comi*), and Haiku says for each whether they built it,
  echoed the tutor or got it wrong, which grammar the message shows on its
  own, and what words the graph lacks. Typos and missing accents count
  as built (the knowledge is there), and so does a "wrong" whose fix is
  the same word: Haiku files mistakes loosely, so the code checks it. An
  accent that makes another word (*dá* for *da*, *e* for *é*) stays wrong.
  A word matched only without its accents is a guess, not a match: the
  judge is told the graph's spelling and that it may be another word, and
  new words are added by their exact spelling, so *da* isn't taken for
  *dá*. That bit when *da* (from the) was filed as *dá* (gives) and never
  added. The contractions (*do, no, ao* and the rest) are in the overlay.
  Eli wants accents written: the tutor mentions a missing one in passing,
  and `<map>` lists the recent slips. Each judgement is a row in
  `evidence`, and levels are worked out when read, so the rules can change
  without losing data. How well they hold each idea comes from the model
  spaced repetition uses (`worker/memory.ts`): a stability in days, a
  day after the first build, multiplied by up to three by each right use
  on a later day (more the closer they were to forgetting), halved by a
  mistake, and the chance they'd recall it now, which falls as the days
  pass. From that: built, solid (it holds three weeks), fading (it held a
  week or more and has probably gone), shaky (one of the last three uses
  was wrong). An idea opens the ideas that need it once it holds two days,
  in practice once it's built on two separate days, and it's due when the
  chance they'd recall it drops below 85%. Until December 2026 one right
  use opened the next ideas, and a learner built ten in a day that didn't
  settle (Why it should work, above). `GET /api/graph` judges anything pending and returns the
  learner's map. After each message the tutor gets `<map>` (`mapBlock`):
  what's next on the map, what's due (least held first, so after a gap
  the newest ideas come first), a note to hold back new ideas when four or
  more are built only once, what's shaky (with the fixes), what's fading,
  what they say they know but haven't shown, and notes on what's around
  for other languages they know, with how each relates (shared, divergent,
  false friend, absent), since we can't tell how well they know them:
  Brazilian Portuguese for Portuguese (`graph/parallels.json`, in the
  course apps' cross-language shape), and Russian, Hebrew and Bulgarian
  for Macedonian (the course's own `cross-language.ts`). The prompt calls it a machine's hint and tells
  the tutor to trust the conversation over it, and sets the pace as an
  intent (`PACE` in `worker/prompt.ts`): a sitting is mostly old ideas in
  new combinations, two or three new ones at most, built out of what's due. The judge records claims
  ("I know the past tense", level claimed) and languages. Once they've
  reached 80% of the trackable grammar (sounds, stress and cognates can't
  be seen in typing), `<map>` says the map ends there for now, and Eli
  gets one email per learner (`worker/notify.ts`, pwa kit notify/;
  `ALERT_TO` secret) so he can extend the graph. Every Monday Opus
  rereads a sample of each learner's week with Haiku's verdicts
  (`worker/audit.ts`, table `audits`), corrects the evidence it disagrees
  with, and emails Eli only when agreement drops below 85%. Eli doesn't
  review the tables by hand. Extending the grammar is
  Opus's job, by hand into the overlay and reviewed: in a test it placed
  new grammar better than Sonnet and knew Portugal's forms, while Haiku
  dropped *ter de*. Words are Haiku's: it got every form right.
- Sessions: a pause of 30 minutes draws a dated separator, and the tutor
  gets `<session minutes=...>` after the latest message. Done for today
  (the + menu) sends "Done for today."; the tutor closes in two or three
  lines, what they worked out and what comes next, and the app draws End
  of session under it. They often just say they're stopping, or agree
  when the tutor suggests it, without tapping Done (a math session ended
  on "This was fun" in December 2026, and never counted as finished), so
  the tutor closes those itself, with `{{end}}` as the last line (the
  `end` widget, which draws nothing). After that, or after any pause of 30 minutes, a
  Start the next session button sits above the box and sends "Let's start
  the next session.", which the tutor opens with a warm-up. Both texts are
  DONE and NEXT in `worker/prompt.ts` and `src/components/Chat.svelte`. Somewhere past
  twenty minutes, at a natural stopping point, it says once, lightly, that
  this would be a good place to stop for today. The lessons are fun enough
  that people binge, and more sticks when practice is spread
  out. It never makes a farewell speech: an earlier version said goodbye
  so firmly that coming back the same day felt like knocking again after
  leaving someone's house. A one-time "half an hour in" note in the app was
  tried and dropped: the tutor's nudge is enough.
- The daily reminder: a push notification at the learner's time
  (Settings > Daily reminder, default 18:30 in their time zone, taken from the
  app's requests), only on days they haven't written to the tutor yet, in
  any course. One a day however many courses they keep: it's about the
  course they wrote in last, and a tap opens that course, also when the app
  is already open (the service worker tells the page where to go). A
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
  InstallBanner in a phone's browser, then PushBanner for the reminder.
  A computer gets only the reminder, in the tab, since web apps live in a
  tab there. Closing either never brings it back in that browser, and a
  toast says where to find it (the browser's menu, Settings): on a
  computer the install card kept coming back every session (December
  2026).
- The word list (icon at the top right): every `[[...]]` the tutor wrote,
  in the order it first came up, by day, with English that Haiku writes in
  batches from the message each came from (`worker/words.ts`, table
  `words`, filled after each reply and when the list opens).
- The tutor meets the learner's mood (a little excitement when they're
  excited, warmth when they struggle). Eli wants this as the smallest
  nudge: too much reads as fake.
- `[[words]]` in a reply become buttons (`src/lib/markdown.ts`). A tap
  fetches `/api/say` (`worker/speech.ts`), which calls Azure directly with
  each course's voice (pt-PT-RaquelNeural, mk-MK-MarijaNeural) and the
  course apps' settings (a little slower, 300 ms of silence first so a
  phone doesn't clip the start). One key, `AZURE_SPEECH_KEY`, works for
  every voice in its region (eastus). It used to go through the Portuguese
  app's `SpeechApi` over a service binding, but the Macedonian app predates
  SpeechApi and old courses aren't redeployed for Mundo, so now no course
  app has to be running.
- Models run on each learner's own OpenRouter key (connect or paste in
  Settings), like Slow Reader. The tutor is Sonnet: the prompt is written
  for it, and the model choice in Settings was dropped. It's Sonnet 5.6 at
  its default effort, medium (5.5's default was high). Haiku does the
  cheap background work (summaries, words, the languages' judge), Sonnet
  judges the subjects, and Opus does the weekly audit.
- `POST /api/prompt` returns the request the tutor would get, without
  sending it.
- A blank screen on a learner's phone is invisible from here, so the
  kit's boot guard (shell `index.html`, a plain script ahead of the
  bundle) sends every error to `/api/client-log`, the kit's remote-log
  sink, as `[boot]` lines in Workers Logs (`client-log`), and if the app
  hasn't drawn anything after ten seconds it shows a link to the kit's
  reset page. Written here in December 2026, after the installed app went
  blank for Eli after a deploy, and promoted to the kit.
- `GET /api/translate?story=&n=` returns the English for a passage.

## Roadmap

- More subjects, the ones that can be worked out from a few principles:
  physics (mechanics first: predict, get it wrong, fix the model),
  chemistry (from an element's place in the periodic table you can predict
  how it behaves), physical geography (from latitude, winds, rain shadows
  and rivers you can work out most of a map), the fundamentals of history (causes, with dates and names hanging
  off them), music theory (the major scale from its step pattern, then
  keys and chords), botany by plant families, and logic and rhetoric. Facts
  that have to be remembered (capitals, anatomy) don't fit the method.
- Math as a hub for the subjects that use it. Physics and economics
  (personal finance, macro) give a reason to learn math, and a learner can
  meet a physics problem that needs math they don't have yet. It works the
  other way too: the best problem for a math idea may need physics or
  economics they haven't met. Each course keeps its own graph, with
  links between graphs in both directions (speed in physics requires
  rate in math; a math idea taught through a rocket can point to the
  physics it borrows), and with one tutor and one memory across courses
  (below), a detour into another course's idea becomes natural. Whether
  they stay separate courses at all is open. For now the math tutor
  explains the bit of physics or economics a problem needs.
- Geometry and trigonometry, as a course of their own.
- Math: a photo of working on paper, read by the tutor; a drill for
  recall (times tables past ten), spread over days; the fraction bar as
  a widget, if fractions need a picture to tap; jumps on the number line
  (3 + 4 as two hops) and lines a learner draws on the graph.
- The tutor acting in the app, not only describing it: starting the next
  session, changing a setting, adding a course, as tools like
  `app_guide`, each confirmed by the learner.
- More sentence tools: a tag mode (a label for every word, from a palette
  the tutor offers), brackets inside brackets for clauses, and sentence
  diagrams drawn from the brackets.
- Threads: several conversations for one learner and language, each on
  its own topic (the café in one, a story in another), for variety. They
  share the learner's level and memory, so a word learned in one thread
  can come back in another; each keeps its own history and summaries.
- More books, and a page to read a whole story with the bookmark marked.
- Taking a photo of a sign and asking about it.
- Speaking practice. Listening to the phrases gives Eli the feel of the
  sound, but saying them alone isn't speaking to someone. Two levels: a
  scripted one, where the tutor asks for a sentence, the learner records it,
  and Azure's pronunciation assessment (the same key as the voices) scores
  each word and sound against the sentence they meant; and an unscripted
  one, a conversation with a model that hears audio itself, not a
  transcript, and can say which sound was off.
- Fractional credit. Today a use of an idea counts in full, and the
  ideas under it count only when the judge names them. Math Academy
  credits each idea underneath by how much a problem exercises it, and
  the judge could say the same: solving \(3x + 2 = 11\) uses inverse
  operations fully and the order of operations only a little. For a
  language the judge's yes or no is probably enough; math and physics
  have more range.
- The graph as scaffolding. We draw a graph because a strong model drafts
  it once and a cheaper chat model applies it every turn, much as labs
  train small models on a larger one's output. As the tutor's own model
  gets better, its judgement of what a learner holds and what comes next
  may beat both the graph and the numbers in `worker/memory.ts` (the
  bitter lesson), and the graph would shrink to a record of the evidence.
  Keep the evidence either way: it's what tells us whether it worked.
- A smarter judge. Haiku's verdicts on single words vary from run to run
  (one run passed *dá* for *da*, another caught it). The judge's calls are
  few tokens, so Sonnet may be worth it, or a model built for
  classification and decisions from OpenRouter's list. Try them on the
  learners' real messages against the Monday audit's corrections.
- One tutor, one memory, through Pyramid. Today each course is its own
  conversation and its tutor knows nothing of the others: in December
  2026 the Portuguese tutor didn't know Eli was learning Macedonian when he
  linked *sou* to Macedonian *турист сум*, Hebrew נסעתי and English "Am
  not!", the best moment of that week, and it answered in a line. The
  direction (Eli, December 2026): the tutors become one tutor across
  courses, with one memory of the learner, kept in Pyramid. That also
  settles memory past compression: summaries in tiers keep the
  conversation's story, and Pyramid recalls any detail on demand (goals,
  old tangents, what they found in another course), so Mundo doesn't need
  a recall system of its own, and nobody puts things into the prompt by
  hand. Nothing is compressed yet (Eli's conversation is about 27,000 of
  the 100,000 characters kept whole).
- A layer of ideas above the languages (the polyglot graph). Each course
  names its grammar in its own ids, so Portuguese and Macedonian share
  only two (pronoun-drop, pronoun-subject) though they share dozens of
  ideas: the verb says who, gender, clitics, "the" as a word or an ending.
  Opus writes a language-neutral layer of ideas from the briefs, each
  course's concepts point up to it, and familiarity on an idea in one
  language becomes a hint in another ("they built pronoun drop in
  Macedonian: does it ring a bell?"). It's the likely reason each new
  language comes easier, which Eli keeps noticing: the ideas are paid for
  once, and a new language is mostly new forms on slots he already has.
  The cost is on the forms: close languages leak into each other (Eli
  wrote Bulgarian *съм* as *сьм*), so the hints should contrast as often
  as they connect.
- Bulgarian, once it has a brief (sections 1 and 2 are the tutor's map).
  The Bulgarian course would be the source, as Macedonian's is.
- More comparison languages for Portuguese: Russian for Eli (the unstressed vowels
  reduce in a similar way) and Spanish for sound, which our learners have a
  feel for. We don't know how well a learner knows their other languages,
  so a parallel should be offered as a question ("does this ring a bell
  from Russian?") until their answers show it helps.

## Commands

- `npm run deploy` - check, build and deploy (needs `CLOUDFLARE_API_TOKEN`)
- `npm run db:migrate` - D1 migrations on mundo-db (remote)
- Local: `npm run build`, `node test/fake-login.mjs`, `.dev.vars` with
  `LOGIN_ISSUER=http://localhost:8790` and `ALLOWED_EMAILS=eli@test.dev`,
  `npx wrangler dev`. Add `AZURE_SPEECH_KEY` to `.dev.vars` for the
  voices.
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
lists who may sign in. `AZURE_SPEECH_KEY` is the voices (Azure Speech, eastus).

## Rules

- Ask before deploying or running a remote migration.
- No paid features: Stripe and a paywall were removed from the course
  apps on purpose.
- The repo is public: no learners' names or personal details in code,
  docs or commit messages. Say "a learner".

## Wording

`README.md` is a copy of this file: change both, or copy one over the
other.

Run the writing skill (`.claude/skills/writing/SKILL.md`) over the
prompt, any app copy you change, and docs like this one, before you
commit. Use a single spaced hyphen, never an em-dash or a double hyphen,
in everything, code comments included.
