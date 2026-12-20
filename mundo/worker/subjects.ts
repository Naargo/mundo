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
  writing: string // how to set things out on a phone screen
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

// How the judge and the audit read an answer sent from a sentence to tap
// (src/lib/sentence.ts).
export const TOOLS_NOTE =
  'Answers they gave by tapping look like {{show: ...}}: *old* is a word they picked, [my little sister](subject) a group they bracketed and labelled, rab|bit a word they split, and ^ marks the syllable they said is stressed. The tutor\'s {{pick: ...}}, {{bracket: ...}} or {{split: ...}} just before says what they were asked to do.'

// Showing a correction the same way, for both English courses.
const SHOW =
  "Their answer comes back as a {{show: ...}} line. To show an answer or a correction the same way, after they've tried and never before, write a {{show: ...}} line yourself."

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
    writing: `Typing an answer about letters is slow on a phone, so give them words to tap instead. Write it on a line of its own at the end of your message:
- {{split: syllables | rabbit napkin robot}}: they tap between letters to split each word. Use {{split: parts | unhelpful replay}} for word parts.
- {{stress: rab|bit e|con|o|my}}: the words come already split, and they tap the stressed syllable.
- {{pick: suffixes | The careful hikers walked slowly.}}: they tap the words you name in a sentence.
Splitting a word and finding its stress are two different ideas, so ask about them separately at first. Once both come easily, {{split: syllables, stress | economic}} asks for both in two steps: they split, then tap the stressed syllable.
Use a tool when the question is about where a word splits, where its stress is, or which words fit; ask in words when you want them to explain, predict or spell. An answer looks like rab|bit, with ^ before the stressed syllable (^rab|bit). ${SHOW}
When you talk about particular letters in a word, show them: {{mark: ec[o]nomy}} draws *economy* with that *o* highlighted, and {{mark: [e]c[o]nomy}} highlights both. It works in the middle of a sentence ("listen to the {{mark: ec[o]nomy}} in..."), so use it instead of "the second *o*" whenever it saves them counting letters.
Otherwise write a word split into syllables with hyphens (*rab-bit*), a root or an affix in bold (**port**), and a word built from parts with plus signs (*hope + ing = hoping*).`,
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
    writing: `Typing "old is an adjective, dog is a noun" is slow on a phone, so give them the sentence to tap instead. Write it on a line of its own at the end of your message:
- {{pick: adjectives | The old dog barked at the mailman.}}: they tap the words you name. One kind of word at a time.
- {{bracket: subject, predicate | My little sister broke the window.}}: they tap the first and last word of each group, then pick its label from the ones you list. With one label, every group gets it.
Use one whenever the question is which words in a sentence do what; ask in words when you want them to explain, predict or write. Groups don't nest, so for a group inside a group, ask about one level at a time. Keep it to sentences of about fifteen words or fewer. Their answer looks like *old* for a word they picked and [My little sister](subject) for a group. ${SHOW}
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
}
