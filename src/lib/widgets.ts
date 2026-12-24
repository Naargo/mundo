// The widgets: everything the tutor can put in a message that the app draws
// as more than text. One entry each, read by both sides: the worker builds
// the tutor's instructions and the judge's notes from it (worker/prompt.ts,
// worker/graph.ts, worker/audit.ts), and the app builds its parser from it
// (lib/markdown.ts). Each course lists the widgets it uses
// (worker/languages.ts, worker/subjects.ts).
//
// The pattern, for every widget: the tutor writes a marker in its message;
// the app draws it; whatever the learner does with it comes back as an
// ordinary message the tutor and the judge can read; only the latest
// reply's widget is live; the app never grades.
//
// A new widget: an entry here, a component that draws it (see Chat.svelte's
// reply snippet), and its name in the courses that use it.

export interface Widget {
  name: string
  // inline: inside a sentence. block: a line of its own.
  place: 'inline' | 'block'
  // For the tutor: what it's for and how to write it. `voice` is the
  // course's voice, for the widgets that play sound.
  tutor: (c: { voice?: string }) => string
  // For the judge and the audit: how the learner's answer reads, when the
  // widget sends one.
  reads?: string
  // A picture of numbers (lib/plot.ts): the learner's answer comes back as
  // the same marker, with their spots in stars, and their bubble draws it
  // again. The other tapping widgets answer with a {{show: ...}} line.
  plot?: boolean
  // Like a plot, the answer comes back as the same marker, filled in, and
  // their bubble draws it again (blanks).
  echo?: boolean
}

export const WIDGETS: Record<string, Widget> = {
  say: {
    name: 'say',
    place: 'inline',
    tutor: ({ voice }) =>
      `[[economy]]: a button that plays the word or phrase in a ${voice ?? 'native'} voice. Use it whenever the question is how something sounds. Put a whole phrase in one pair of brackets, since a short word alone comes out clipped, and give a word a little context when its stress changes with its job ([[a record]], [[to record]]). The button shows the word, so when you're asking how it's spelled, write [[?human]]: it plays the word without showing it, on a button that says *the word*. With several on screen, name each so they can tell them apart: [[?cabin | first word]], [[?paper | second word]].`,
  },
  mark: {
    name: 'mark',
    place: 'inline',
    tutor: () =>
      `{{mark: ec[o]nomy}}: the word with the letters in square brackets highlighted, in the middle of a sentence. It's still the word, so the sentence has to read right without the highlight: name the letter too, as in "the *o* in {{mark: ec[o]nomy}}", never "the {{mark: ec[o]nomy}}" for the letter. Use it whenever you talk about particular letters, so they never have to count to find "the second o". {{mark: [e]c[o]nomy}} highlights both. When you ask which letter goes somewhere, highlighting it would give the answer, so put a blank there instead: {{mark: hum[_]n}}.`,
  },
  choose: {
    name: 'choose',
    place: 'block',
    tutor: () =>
      `{{choose: First option | Second option}}, as the last line of a message: buttons under it, and a tap sends the option as their reply; they can still type something else. The buttons are the list, so ask the question in the text and leave the options to them, rather than listing them twice. Keep each option short and in the words they'd say ("Reading a story"). Use them for real choices, like what to work on next, never for the answers to a question you're asking.`,
  },
  pick: {
    name: 'pick',
    place: 'block',
    tutor: () =>
      `{{pick: adjectives | The old dog barked at the mailman.}}: they tap the words you name in the sentence. The label is what they read ("Tap the adjectives"), so word it as the task, in names they already have ("the word that changed", before they know it's a verb).`,
    reads: '*old* is a word they picked',
  },
  bracket: {
    name: 'bracket',
    place: 'block',
    tutor: () =>
      `{{bracket: subject, predicate | My little sister broke the window.}}: they tap the first and last word of each group, then pick its label from the ones you list. With one label, every group gets it. Groups don't nest, so for a group inside a group, ask one level at a time.`,
    reads: '[my little sister](subject) is a group they bracketed and labelled',
  },
  split: {
    name: 'split',
    place: 'block',
    tutor: () =>
      `{{split: syllables | rabbit robot}}: they tap between letters to split each word. {{split: parts | unhelpful}} for word parts. With stress in the list ({{split: syllables, stress | economic}}) it takes two steps: they split, then tap the stressed syllable.`,
    reads: 'rab|bit is a word they split, and ^ marks the syllable they said is stressed (^rab|bit)',
  },
  stress: {
    name: 'stress',
    place: 'block',
    tutor: () => `{{stress: rab|bit e|con|o|my}}: the words come already split, and they tap the stressed syllable.`,
    reads: '^ marks the syllable they said is stressed (e|^con|o|my)',
  },
  math: {
    name: 'math',
    place: 'inline',
    tutor: () =>
      `\\(\\frac{2}{3}\\): math, written in LaTeX between \\( and \\), and the app draws it. Use it for anything with a fraction, a power, a root or a symbol, even mid-sentence ("each gets \\(\\frac{2}{3}\\)"); plain numbers can stay plain. \\[ ... \\] sets a line of math on its own, for working you want them to look at. Keep the LaTeX simple (\\frac, ^{}, \\sqrt, \\times, \\div, \\le), and never use $ for math, since $ is money here. Their box mixes text and math too, with ∑ to switch, so their answers come back the same way.`,
    reads: 'math they typed comes as LaTeX between \\( and \\) (\\frac{2}{3} is two thirds)',
  },
  numberline: {
    name: 'numberline',
    place: 'block',
    plot: true,
    tutor: () =>
      `{{numberline: 0..2 by 1/4 | 1/2; A: 5/4}}: a number line from 0 to 2 with a tick every quarter, and points on it. A point shows its value, or its name if you give it one (A: 5/4), so name it to ask what it is. Only whole numbers and the ends are labelled, and they can't read a tick's value by tapping it, so finding 3/4 means counting quarters. Put a task first to have them place points: {{numberline: Put 3/4 on the line | 0..2 by 1/4}}. Without a task they can still tap a spot to ask you about it. Their spots come back to you as the same line in stars (*3/4*), with anything they typed after it.`,
    reads: '{{numberline: ...}} comes back with the spots they tapped in stars (*3/4*), then anything they typed: an answer to the task the tutor gave, or a spot they are asking about',
  },
  graph: {
    name: 'graph',
    place: 'block',
    plot: true,
    tutor: () =>
      `{{graph: -5..5 | y = 2x + 1; P: (1, 3)}}: a grid from -5 to 5 both ways (x 0..10, y 0..100 by 10 for different axes), with curves (y = ..., or x = 3 for an upright line) and points. A curve shows its equation and a point its coordinates, or its name if you give one (f: y = x^2, P: (1, 3)), and then they don't see its values even when they tap it. Put a task first to have them place points: {{graph: Plot (2, -1) | -5..5}}. Their tap lands where grid lines cross, or on a curve, so "tap where it's lowest" works too, and they see no coordinates while they place points. Without a task they can tap any spot to read its value and send it to you with a question ("why is it flat here?"), on this graph or an older one. Their spots come back to you as the same graph with the spots in stars (*(1, -1)*), with anything they typed after it.`,
    reads: '{{graph: ...}} comes back with the spots they tapped in stars (*(2, -1)*, *P: (1, 3)*), then anything they typed: an answer to the task the tutor gave, or a spot they are asking about',
  },
  blanks: {
    name: 'blanks',
    place: 'block',
    echo: true,
    tutor: () =>
      `{{blanks: I ___ this music. | It was an ___ concert. | Her ___ was obvious.}}: sentences with a box for each ___, one sentence per |, so they type only the missing words and send them together, instead of typing every sentence out. Use it when the question is a word's form or spelling (a verb's ending, a suffix), and a few sentences at once make a good drill; when the question is building the sentence, have them write it whole, since building it is the practice.`,
    reads: '{{blanks: ...}} comes back with what they typed in each box in stars (I *enjoy* this music.), then anything they typed after it',
  },
  problem: {
    name: 'problem',
    // Two lines of its own around the problem: lib/markdown.ts takes it out
    // before the one-line markers, since its math has braces.
    place: 'block',
    tutor: () =>
      `{{problem}} and {{/problem}}, each on a line of its own, put the problem between them in a bordered card, so it stands out from the talk around it: the whole problem, the situation and the question ("Two omelets, three people. How much does each get?"), with math, lists and new lines as anywhere else. Use it for a problem they're to work out, one card at a time; keep explanations, hints and praise outside it. They answer in the box as usual.`,
  },
  end: {
    name: 'end',
    // Not drawn: markdown.ts takes it out, and Chat.svelte ends the session.
    place: 'inline',
    tutor: () =>
      `{{end}}, as the last line of the message that closes a session: the app marks the session finished, as their Done for today does (End of session under it, a Start the next session button, and a check by the course in their menu). Write it when you close because they've said they're stopping, in whatever words, or agreed to stop when you suggested it; not when you only suggest stopping. After Done for today it isn't needed.`,
  },
  show: {
    name: 'show',
    place: 'block',
    tutor: () =>
      `{{show: ...}}: draws an answer the way the tapping widgets do (*old*, [my little sister](subject), rab|bit, ^rab|bit). Their answers from those widgets come back as a show line; write one yourself to show an answer or a correction, after they've tried, never before.`,
  },
}

// The block widgets the app draws, for its parser. Book passages ({{read}},
// {{next}}) are a separate feature: the worker swaps them for the text as
// the reply streams (worker/books.ts).
export const BLOCKS = Object.values(WIDGETS)
  .filter((w) => w.place === 'block' && w.name !== 'problem')
  .map((w) => w.name)

// The widgets whose answer comes back as their own marker, filled in.
export const ECHOES = Object.values(WIDGETS)
  .filter((w) => w.plot || w.echo)
  .map((w) => w.name)

// The pictures of numbers, drawn by NumberLine and Graph.
export const PLOTS = Object.values(WIDGETS)
  .filter((w) => w.plot)
  .map((w) => w.name)

// The tutor's instructions for a course's widgets, one line each.
export function widgetDocs(names: string[], c: { voice?: string }): string {
  return names
    .map((n) => WIDGETS[n])
    .filter(Boolean)
    .map((w) => `- ${w.tutor(c)}`)
    .join('\n')
}

// For the judge and the audit: how answers from a course's widgets read.
// The sentence widgets answer with a {{show: ...}} line; the pictures of
// numbers answer with their own marker.
export function widgetReads(names: string[]): string {
  const ws = names.map((n) => WIDGETS[n]).filter((w) => w?.reads)
  const shows = ws.filter((w) => !w.plot && !w.echo).map((w) => w.reads)
  const plots = ws.filter((w) => w.plot || w.echo).map((w) => w.reads)
  const out = [
    shows.length ? `Answers they gave by tapping come back as a {{show: ...}} line: ${shows.join('; ')}.` : '',
    plots.length ? `Answers on a picture or in boxes come back as the widget's own marker on a line of its own: ${plots.join('; ')}.` : '',
  ].filter(Boolean)
  return out.length ? `${out.join(' ')} The tutor's widget just before says what they were asked to do.` : ''
}

// The app's own messages (session buttons, a {{choose}} tap) match however
// they're punctuated: the tutor's "Done for today" button is the same as
// the + menu's "Done for today."
export const same = (a: string, b: string) => {
  const norm = (s: string) => s.trim().toLowerCase().replace(/[.!?]+$/, '')
  return norm(a) === norm(b)
}
