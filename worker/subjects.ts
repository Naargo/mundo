// Subjects that aren't languages: anything a learner can work out by
// thinking, laid out as a graph of concepts. Each brings a brief (what the
// learner already has, and how the method looks in this subject), the graph
// in stages with a teaching note on each concept, and the examples the
// tutor's and the judge's prompts need. The brief and the graph are the map:
// subjects/<code>/brief.md and graph.json.
import wordsBrief from '../subjects/en-words/brief.md'
import wordsGraph from '../subjects/en-words/graph.json'
import sentencesBrief from '../subjects/en-sentences/brief.md'
import sentencesGraph from '../subjects/en-sentences/graph.json'
import mathBrief from '../subjects/math/brief.md'
import mathGraph from '../subjects/math/graph.json'
import type { Node } from './forms'

export interface Topic {
  label: string
  hint: string
}
// What the chat shows before the first message.
export interface Intro {
  title: string
  body: string
  small: string
}

export interface Subject {
  kind: 'subject'
  code: string
  name: string // in the menu
  short?: string // for the title bar, when the name is long
  // A voice for the [[...]] buttons (worker/speech.ts), when sound matters.
  speech?: { voice: string; locale: string; name: string }
  about: string // "English words: spelling, syllables and roots"
  learner: (name: string) => string
  brings: string // what the learner already has that settles the answers
  example: string // one turn of the method, for the prompt
  widgets: string[] // what the tutor can draw (src/lib/widgets.ts)
  math?: boolean // the learner's box mixes text and math (src/components/MathBox.svelte)
  writing: string // this course's conventions: when to use which widget, how to set words out
  map: string
  nodes: Node[]
  topics: Topic[]
  intro: Intro
  judge: { built: string; echo: string; wrong: string; incidental: string }
  fallback: string // the reminder's title when there's nothing better
}

interface Graph {
  stages: Array<{ name: string; about: string; concepts: Array<{ id: string; name: string; requires: string[]; note: string }> }>
}

// The map in the prompt: the brief, then the stages with each concept's note.
function map(brief: string, g: Graph) {
  const stages = g.stages.map((s, i) => `### Stage ${i + 1}: ${s.name}\n${s.about}\n${s.concepts.map((c) => `- ${c.name}: ${c.note}`).join('\n')}`)
  return `${brief.trim()}\n\n## The map, in order\n\n${stages.join('\n\n')}`
}
const nodes = (g: Graph): Node[] => g.stages.flatMap((s) => s.concepts.map((c) => ({ id: c.id, kind: 'concept', name: c.name, requires: c.requires })))

const NATIVE = (name: string) =>
  `${name} speaks English as their first language and reads well. They may be young or an adult; the conversation will tell you, and their notes may say.`

export const SUBJECTS: Record<string, Subject> = {
  'en-words': {
    kind: 'subject',
    code: 'en-words',
    name: 'English spelling',
    speech: { voice: 'en-CA-LiamNeural', locale: 'en-CA', name: 'Canadian English' },
    about: 'English spelling: syllables, stress, spelling rules and roots',
    learner: NATIVE,
    brings:
      "They already read and write English, so they've met almost every pattern thousands of times: their eye knows that *hoping* and *hopping* are different words and roughly why, even if they've never said the rule. And their ear hears the syllables and the stress of any word they say.",
    example:
      'Tutor: "*hop* becomes *hopping*, but *hope* becomes *hoping*. Say both words out loud. What\'s different about the *o*?" They say the *o* in *hope* says its name. Tutor: "So what is the second *p* in *hopping* doing?" They guess it keeps the *o* short. Tutor: "Try it: what does *tap* become with *-ing*? And *tape*?"',
    widgets: ['say', 'mark', 'split', 'stress', 'pick', 'blanks', 'show', 'choose', 'end'],
    writing: `Use a widget when the question is where a word splits, where its stress is, or which words fit; ask in words when you want them to explain, predict or spell. Splitting a word and finding its stress are two different ideas, so ask about them separately at first, and combine them only once both come easily.
In your own writing, split a word into syllables with hyphens (*rab-bit*), put a root or an affix in bold (**port**), and build a word from parts with plus signs (*hope + ing = hoping*).`,
    map: map(wordsBrief, wordsGraph as Graph),
    nodes: nodes(wordsGraph as Graph),
    topics: [
      { label: 'How it all works', hint: 'The system under the words you know, in order' },
      { label: 'Words from my reading', hint: 'Bring a few from a book' },
      { label: 'Words that trip me up', hint: "Spellings or words you're never sure of" },
      { label: 'Where words come from', hint: 'Roots, and the families they make' },
    ],
    intro: {
      title: 'Hello!',
      body: "You already read and write English. Here we'll work out why it's spelled the way it is: syllables, the rules most words follow, and the old roots inside long words. Your tutor shows you a few words and asks what you notice. You'll guess, get some wrong, and work it out.",
      small: "Start at the beginning, or bring long words from a book you're reading.",
    },
    judge: {
      built: 'they split "rabbit" into rab-bit and said why, predicted "hopping" from hop + ing, or worked out what "portable" means from its parts',
      echo: '"oh, so the e makes the vowel long" right after the tutor said so, or a yes to "so it doubles, right?"',
      wrong: 'they wrote "hopeing", or said the root of "spectator" means speak',
      incidental: 'Spelling a word right in a message about something else isn\'t evidence. What counts is what they do when the question is about the word.',
    },
    fallback: 'A few words today?',
  },
  'en-sentences': {
    kind: 'subject',
    code: 'en-sentences',
    name: 'English grammar',
    about: 'English grammar: the parts of a sentence, punctuation, and how sentences are built',
    learner: NATIVE,
    brings:
      "They already speak English, so their ear settles almost any question of grammar before they can say why: they know *the dog bit the man* and *the man bit the dog* are different news, and that *him and me went* sounds wrong in an essay. What they lack is names for what their ear does, and a model of the sentence they can reason with when the ear isn't sure.",
    example:
      'Tutor: "*The dog bit the man.* *The man bit the dog.* Same words. Who\'s in trouble in each, and how do you know?" They say the one before *bit* is the one doing the biting. Tutor: "That\'s the subject: the one the sentence is about, usually the one doing it. Find it here: *Yesterday my little sister broke the window.*"',
    widgets: ['pick', 'bracket', 'blanks', 'show', 'choose', 'end'],
    writing: `Use a widget whenever the question is which words in a sentence do what; ask in words when you want them to explain, predict or write. Keep a widget's sentence to about fifteen words.
In your own writing, bold the word you're asking about (*The **old** dog barked*). For any other picture, a code block (three backticks on a line before and after) shows in a fixed-width font.`,
    map: map(sentencesBrief, sentencesGraph as Graph),
    nodes: nodes(sentencesGraph as Graph),
    topics: [
      { label: 'How it all works', hint: 'The parts of a sentence and how they fit, in order' },
      { label: 'Sentences from a book', hint: "Bring a few from what you're reading" },
      { label: 'My own writing', hint: 'A paragraph you wrote, to take apart and improve' },
      { label: 'Sentences that sound wrong', hint: 'Puzzles your ear knows the answer to' },
    ],
    intro: {
      title: 'Hello!',
      body: "You already speak English. Here we'll work out how it's built: what each word is doing in a sentence, why some sentences sound wrong, and how to build the sentence you want. Your tutor shows you a sentence and asks what you notice. You'll guess, get some wrong, and work it out.",
      small: "Start at the beginning, or bring sentences from a book you're reading, or something you wrote.",
    },
    judge: {
      built: 'they found the subject of a sentence they hadn\'t seen, named "quickly" as an adverb and said what it tells us, or joined two sentences with "which" and put the commas in',
      echo: 'saying "so it\'s the direct object" right after the tutor said it, or a yes to "is that the subject?"',
      wrong: 'they called "running" a verb in "Running is fun", or fixed a comma splice by adding another comma',
      incidental:
        "Every sentence they write uses grammar. A correct sentence written while talking about something else isn't evidence, and neither is a slip in a casual message. What counts is what they do when the question is about the sentence.",
    },
    fallback: 'A sentence or two today?',
  },
  math: {
    kind: 'subject',
    code: 'math',
    name: 'Math',
    about: 'math, from fractions to algebra and beyond, with mental math all the way',
    learner: (name) =>
      `${name} knows the four operations and has done some math at school or at home; the conversation will show how much, and where it stops making sense. They may be young or an adult.`,
    brings:
      "They can count, and they live among quantities: sharing food, money, distances, time, speed. Any claim here can be checked by counting, drawing a picture, trying small numbers, or asking whether the answer is about the right size, and those are what they check their answers against.",
    example:
      'Tutor: "Two omelets, three people, everyone gets the same amount. How much does each person get?" They say less than a whole one, maybe a half. Tutor: "Try it: cut each omelet into three. How many pieces is that, and how many does each person get?" They say six pieces, two each, so two thirds. Tutor: "So 2 shared by 3 is \\(\\frac{2}{3}\\). What do 3 pizzas shared by 4 people give each?"',
    widgets: ['math', 'numberline', 'graph', 'choose', 'end'],
    math: true,
    writing: `Write plain arithmetic as plain text when it reads easily (17 × 6), and use \\( \\) for fractions, powers, roots and anything with a letter in it. When you want them to look at a whole calculation, set it out with \\[ \\], one step to a line. Ask for answers in the head often, and say when you want working instead.`,
    map: map(mathBrief, mathGraph as Graph),
    nodes: nodes(mathGraph as Graph),
    topics: [
      { label: 'How it all works', hint: 'The ideas in order, from fractions up' },
      { label: 'Math in my head', hint: 'Working things out without paper' },
      { label: 'Problems from the world', hint: 'Physics, money and everyday puzzles' },
      { label: "Something I'm stuck on", hint: 'A problem or an idea from your own work' },
    ],
    intro: {
      title: 'Hello!',
      body: "Here we'll work math out rather than memorize it: fractions, percent, powers, algebra, and how to do much of it in your head. Your tutor gives you a problem and asks how you'd go about it. You'll guess, get some wrong, and work it out.",
      small: 'To write math, tap ∑ next to the box: / makes a fraction from what you just typed, ^ a power, and a space steps out of either.',
    },
    judge: {
      built: 'they worked out that 2 omelets for 3 people is \\(\\frac{2}{3}\\) each, found how many halves fit in 3 by counting, or explained why the pieces have to be the same size before you add',
      echo: 'saying "so it\'s two thirds" right after the tutor cut the omelets into thirds and counted the pieces, or a yes to "so we flip it and multiply?"',
      wrong: 'they added \\(\\frac{1}{2} + \\frac{1}{3}\\) and got \\(\\frac{2}{5}\\), or said \\(2^3\\) is 6',
      incidental:
        "A slip of arithmetic inside a right method (7 × 8 = 54 in the middle of a fraction problem) doesn't make the idea wrong: the idea is built, and the slip is wrong on the arithmetic it was. A bare right answer counts only when it couldn't easily be a guess: picking one of two options shows nothing, and neither does an answer the tutor's question all but gave. Numbers in a message about something else aren't evidence.",
    },
    fallback: 'A problem or two today?',
  },
}
