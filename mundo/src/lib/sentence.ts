// Sentences to tap, for the subjects (worker/subjects.ts). The tutor writes a
// marker on a line of its own, and the app draws the sentence as words the
// learner taps:
//   {{pick: adjectives | The old dog barked at the mailman.}}
//   {{bracket: subject, predicate | My little sister broke the window.}}
//   {{split: syllables | rabbit napkin elephant}}
//   {{stress: e|con|o|my his|tor|i|cal}}     already split: tap one part
// A split with stress in its labels ({{split: syllables, stress | ...}}) is
// both in two steps: split, then pick the stressed part.
// Their answer goes back as a {{show: ...}} line, which the tutor can also
// write to show an answer or a correction:
//   *old*                 a word they picked
//   [My little sister](subject)    a group they bracketed, with its label
//   rab|bit  ^el|e|phant  a word split into parts, ^ before the stressed one
// The app never grades: the tutor reads the answer like anything typed.

export type Tool = 'pick' | 'bracket' | 'split' | 'stress'
export interface Task {
  tool: Tool
  labels: string[] // what to pick, the labels for groups, or what to split into
  text: string
}

// A word with the punctuation around it kept apart, so picking "dog." picks dog.
export interface Word {
  pre: string
  core: string
  post: string
}
export function words(text: string): Word[] {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      const m = w.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u)!
      return m[2] ? { pre: m[1], core: m[2], post: m[3] } : { pre: '', core: w, post: '' }
    })
}

export const TOOL = /^\{\{\s*(pick|bracket|split|stress|show):\s*([^}]*)\}\}\s*$/gm

export function task(tool: Tool, body: string): Task {
  // A stress task's | are the word's own splits, not a label separator.
  if (tool === 'stress') return { tool, labels: [], text: body.trim() }
  const i = body.indexOf('|')
  const head = i < 0 ? '' : body.slice(0, i)
  return { tool, labels: head.split(',').map((l) => l.trim()).filter(Boolean), text: (i < 0 ? body : body.slice(i + 1)).trim() }
}

// ---- answers, written as {{show: ...}}

const plain = (w: Word) => `${w.pre}${w.core}${w.post}`

export function encodePick(ws: Word[], picked: Set<number>): string {
  return ws.map((w, i) => (picked.has(i) ? `${w.pre}*${w.core}*${w.post}` : plain(w))).join(' ')
}

export interface Group {
  from: number
  to: number // inclusive
  label: string
}
export function encodeBracket(ws: Word[], groups: Group[]): string {
  const out: string[] = []
  for (let i = 0; i < ws.length; i++) {
    const g = groups.find((g) => g.from === i)
    if (!g) {
      out.push(plain(ws[i]))
      continue
    }
    out.push(`[${ws.slice(g.from, g.to + 1).map(plain).join(' ')}](${g.label})`)
    i = g.to
  }
  return out.join(' ')
}

// cuts: the letter positions a word is split before; stress: which part.
export function encodeSplit(word: string, cuts: number[], stress: number | null): string {
  const parts = splitAt(word, cuts)
  return parts.map((p, i) => (i === stress ? `^${p}` : p)).join('|')
}
export function splitAt(word: string, cuts: number[]): string[] {
  const at = [0, ...[...cuts].sort((a, b) => a - b), word.length]
  return at.slice(1).map((end, i) => word.slice(at[i], end)).filter(Boolean)
}

// ---- reading a {{show: ...}} back, to draw it

export type Shown =
  | { kind: 'word'; word: Word; picked: boolean; parts?: Array<{ text: string; stress: boolean }> }
  | { kind: 'group'; label: string; items: Shown[] }

function shownWord(raw: string): Shown {
  const w = words(raw)[0] ?? { pre: '', core: raw, post: '' }
  let core = w.core
  let picked = false
  // *old* or *old*, with the punctuation outside the stars or in.
  const star = `${w.pre}${w.core}${w.post}`.match(/^([^*\p{L}\p{N}]*)\*(.+)\*([^*\p{L}\p{N}]*)$/u)
  let pre = w.pre
  let post = w.post
  if (star) {
    pre = star[1]
    core = star[2]
    post = star[3]
    picked = true
  }
  if (core.includes('|') || core.startsWith('^')) {
    const parts = core.split('|').map((p) => ({ text: p.replace(/^\^/, ''), stress: p.startsWith('^') }))
    return { kind: 'word', word: { pre, core: parts.map((p) => p.text).join(''), post }, picked, parts }
  }
  return { kind: 'word', word: { pre, core, post }, picked }
}

export function shown(src: string): Shown[] {
  const out: Shown[] = []
  const re = /\[([^\]]+)\]\(([^)]*)\)|(\S+)/g
  for (const m of src.matchAll(re)) {
    if (m[1] != null) out.push({ kind: 'group', label: m[2].trim(), items: m[1].split(/\s+/).filter(Boolean).map(shownWord) })
    else out.push(shownWord(m[3]))
  }
  return out
}
