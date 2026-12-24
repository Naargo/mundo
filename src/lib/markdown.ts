// The little markdown the tutor writes: paragraphs, lists, headings,
// **bold**, *italic*, `code`, ``` blocks, {{mark: ec[o]nomy}} letters, [links](https://...), > quotes, and [[words]]
// to hear, which become buttons that play them. Everything is escaped first;
// only these come back as markup, and only http(s) links. Adapted from Slow
// Reader's lib/markdown.ts.
import { type Task, type Tool, task } from './sentence'
import { BLOCKS, ECHOES, PLOTS } from './widgets'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Math, for the math courses: \( inline \) and \[ display \] LaTeX, drawn by
// KaTeX. KaTeX is loaded only for a course that has math (loadMath, from the
// chat); until it's there, the LaTeX shows as code.
type Katex = { renderToString: (tex: string, o: { displayMode: boolean; throwOnError: boolean }) => string }
let katex: Katex | null = null
export async function loadMath() {
  if (katex) return
  const [k] = await Promise.all([import('katex'), import('katex/dist/katex.min.css')])
  katex = k.default
}
const tex = (s: string, display: boolean) => (katex ? katex.renderToString(s.trim(), { displayMode: display, throwOnError: false }) : `<code>${esc(s.trim())}</code>`)
const MATH = /\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)/g
let maths: string[] = []
// Math comes out before anything else, so * and _ inside it stay LaTeX.
const takeMath = (s: string) =>
  s.replace(MATH, (_, d: string | undefined, i: string | undefined) => {
    maths.push(tex(d ?? i!, d !== undefined))
    return `\u0004${maths.length - 1}\u0004`
  })
const putMath = (h: string) => h.replace(/\u0004(\d+)\u0004/g, (_, i: string) => maths[Number(i)])

// The learner's own words with their math drawn: escaped, nothing else.
export const withMath = (s: string) => {
  maths = []
  return putMath(esc(takeMath(s)))
}

const SPEAKER = '<svg class="ear" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>'

function inline(s: string): string {
  // The words to hear come out first, so emphasis inside them can't break the button.
  const says: string[] = []
  s = s.replace(/\[\[([^\[\]\n]{1,300})\]\]/g, (_, t: string) => {
    says.push(t.trim())
    return `\u0000${says.length - 1}\u0000`
  })
  // A word with letters to look at, {{mark: ec[o]nomy}}, comes out first too.
  const marks: string[] = []
  s = s.replace(/\{\{\s*mark:\s*([^}\n]{1,80})\}\}/g, (_, w: string) => {
    marks.push(w.trim())
    return `\u0002${marks.length - 1}\u0002`
  })
  // A blank to fill in (the ___ dog) isn't emphasis: keep it out of the way.
  s = s.replace(/_{3,}/g, '\u0001')
  let h = esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/__([^_]+)__/g, '<b>$1</b>')
    .replace(/(^|[^*\w])\*([^*\n]+)\*/g, '$1<i>$2</i>')
    .replace(/(^|[^_\w])_([^_\n]+)_(?!\w)/g, '$1<i>$2</i>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
  h = h.replace(/\u0001/g, '___')
  // [_] is a blank where a letter goes, a highlighted underscore (hair spaces
  // keep two of them from running together), for when the
  // tutor asks which letter it is: highlighting the letter would answer it.
  const mark = (m: string) => (/^_+$/.test(m) ? `<mark aria-label="blank">${[...m].join('\u200a')}</mark>` : `<mark>${m}</mark>`)
  h = h.replace(/\u0002(\d+)\u0002/g, (_, i: string) => `<span class="marked">${esc(marks[Number(i)]).replace(/\[([^\]]+)\]/g, (_m, m: string) => mark(m))}</span>`)
  // [[?human]] plays the word without showing it, for when the question is
  // how it's spelled.
  // A bare speaker looked lost, so the button says which word it is, in
  // the tutor's words: [[?cabin | first word]]. Without one it's "the word".
  h = h.replace(/\u0000(\d+)\u0000/g, (_, i: string) => {
    const raw = says[Number(i)].replace(/\*/g, '')
    const hidden = raw.startsWith('?')
    const [word, label] = (hidden ? raw.slice(1) : raw).split('|').map((x) => x.trim())
    const t = esc(word)
    return hidden
      ? `<button type="button" class="say hidden" data-say="${t}">${esc(label || 'the word')}${SPEAKER}</button>`
      : `<button type="button" class="say" data-say="${t}">${t}${SPEAKER}</button>`
  })
  return putMath(h)
}

export function markdown(src: string): string {
  maths = []
  src = takeMath(src)
  const out: string[] = []
  let list: { tag: 'ul' | 'ol'; items: string[] } | null = null
  let para: string[] = []
  const flushPara = () => {
    if (para.length) out.push(`<p>${para.map(inline).join('<br>')}</p>`)
    para = []
  }
  const flushList = () => {
    if (list) out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${list.tag}>`)
    list = null
  }
  // A fenced block (```) is set in a fixed-width font as is: the tutor draws
  // sentences with brackets and labels that must line up.
  let pre: string[] | null = null
  for (const raw of src.replace(/\r/g, '').split('\n')) {
    const line = raw.trimEnd()
    if (/^\s*```/.test(line)) {
      if (pre) {
        out.push(`<pre>${putMath(esc(pre.join('\n')))}</pre>`)
        pre = null
      } else {
        flushPara()
        flushList()
        pre = []
      }
      continue
    }
    if (pre) {
      pre.push(raw)
      continue
    }
    const ul = line.match(/^\s*[-*•]\s+(.*)$/)
    const ol = line.match(/^\s*\d+[.)]\s+(.*)$/)
    const h = line.match(/^#{1,6}\s+(.*)$/)
    const q = line.match(/^>\s?(.*)$/)
    if (!line.trim()) {
      flushPara()
      flushList()
    } else if (ul || ol) {
      flushPara()
      const tag = ul ? 'ul' : 'ol'
      if (list && list.tag !== tag) flushList()
      list ??= { tag, items: [] }
      list.items.push((ul ?? ol)![1])
    } else if (h) {
      flushPara()
      flushList()
      out.push(`<p class="h">${inline(h[1])}</p>`)
    } else if (q) {
      flushPara()
      flushList()
      out.push(`<blockquote>${inline(q[1])}</blockquote>`)
    } else {
      flushList()
      para.push(line)
    }
  }
  if (pre) out.push(`<pre>${esc(pre.join('\n'))}</pre>`)
  flushPara()
  flushList()
  return out.join('')
}

// A reply in pieces: the tutor's writing, passages of the book (put in by
// the server where the tutor wrote {{read ...}} or {{next}}, see
// worker/books.ts), {{choose: a | b}} buttons, and sentences to tap
// ({{pick: ...}}, {{bracket: ...}}, {{split: ...}} and {{show: ...}}, see
// lib/sentence.ts).
export type Part =
  | { kind: 'text'; html: string }
  | { kind: 'tool'; task: Task }
  | { kind: 'show'; text: string }
  | { kind: 'passage'; story: string; n: number; of: number; title: string; en: string; lines: string[][] }
  | { kind: 'choices'; options: string[] }
  | { kind: 'plot'; widget: Plot; body: string }
  | { kind: 'blanks'; body: string }
  | { kind: 'problem'; html: string }

// The pictures of numbers (lib/plot.ts), from the registry.
export type Plot = 'numberline' | 'graph'
// The learner's bubble draws their answers again: a {{show}} line, a plot,
// or filled blanks.
const ECHO = new RegExp(`^\\{\\{\\s*(${['show', ...ECHOES].join('|')}):\\s*([^}]*)\\}\\}\\s*$`, 'gm')

// The tutor's mark that it closed the session.
export const END = /^\{\{\s*end\s*\}\}\s*$/gm
export const closes = (s: string) => /^\{\{\s*end\s*\}\}\s*$/m.test(s)

const PASSAGE = /<passage ([^>]*)>\n?([\s\S]*?)\n?<\/passage>/g
// A problem in a card (widgets.ts, problem): two lines of their own around
// it, since its math has braces the one-line markers can't hold.
const PROBLEM = /^\{\{\s*problem\s*\}\}\s*$([\s\S]*?)^\{\{\s*\/problem\s*\}\}\s*$/gm
// The block widgets, from the registry (lib/widgets.ts).
const MARKER = new RegExp(`^\\{\\{\\s*(${BLOCKS.join('|')}):\\s*([^}]*)\\}\\}\\s*$`, 'gm')

const attrs = (s: string) => Object.fromEntries([...s.matchAll(/(\w+)="([^"]*)"/g)].map((m) => [m[1], m[2]]))

// Sentences to tap and hear, each short enough for the voice (300
// characters): long ones break at a comma or semicolon.
function sentences(line: string): string[] {
  const out: string[] = []
  for (const s of line.split(/(?<=[.!?…])\s+(?=["*\-A-ZÀ-Ú])/)) {
    if (s.length <= 280) {
      out.push(s)
      continue
    }
    let cur = ''
    for (const bit of s.split(/(?<=[,;:])\s+/)) {
      if (cur && cur.length + bit.length > 260) (out.push(cur), (cur = ''))
      cur = cur ? `${cur} ${bit}` : bit
    }
    if (cur) out.push(cur)
  }
  return out
}

export function parts(src: string, streaming = false): Part[] {
  // While a reply streams, a marker can be half-written: hide it until it's
  // whole. A problem still being written shows in its card as it comes.
  if (streaming) {
    src = src.replace(/\{\{[^}]*\}?$/, '')
    if (/^\{\{\s*problem\s*\}\}\s*$/m.test(src) && !/^\{\{\s*\/problem\s*\}\}\s*$/m.test(src.slice(src.lastIndexOf('{{problem')))) src += '\n{{/problem}}'
  }
  // A note that the tutor read a tool (worker/index.ts), for its own history.
  src = src.replace(/^<used [^>]*\/>\n?/gm, '')
  // The tutor closing the session (widgets.ts, end): Chat.svelte draws the end.
  src = src.replace(END, '')
  const out: Part[] = []
  const text = (t: string) => {
    let last = 0
    for (const m of t.matchAll(MARKER)) {
      if (m.index! > last) pushText(t.slice(last, m.index))
      if (m[1] === 'choose') {
        const options = m[2].split('|').map((o) => o.trim()).filter(Boolean)
        if (options.length) out.push({ kind: 'choices', options })
      } else if (m[1] === 'show') out.push({ kind: 'show', text: m[2].trim() })
      else if (m[1] === 'blanks') out.push({ kind: 'blanks', body: m[2].trim() })
      else if (PLOTS.includes(m[1])) out.push({ kind: 'plot', widget: m[1] as Plot, body: m[2].trim() })
      else out.push({ kind: 'tool', task: task(m[1] as Tool, m[2]) })
      last = m.index! + m[0].length
    }
    pushText(t.slice(last))
  }
  const pushText = (t: string) => {
    if (t.trim()) out.push({ kind: 'text', html: markdown(t) })
  }
  const textAndProblems = (t: string) => {
    let last = 0
    for (const m of t.matchAll(PROBLEM)) {
      text(t.slice(last, m.index))
      if (m[1].trim()) out.push({ kind: 'problem', html: markdown(m[1].trim()) })
      last = m.index! + m[0].length
    }
    text(t.slice(last))
  }
  let last = 0
  for (const m of src.matchAll(PASSAGE)) {
    textAndProblems(src.slice(last, m.index))
    const a = attrs(m[1])
    out.push({ kind: 'passage', story: a.story, n: Number(a.n), of: Number(a.of), title: a.title, en: a.en, lines: m[2].split('\n').filter((l) => l.trim()).map(sentences) })
    last = m.index! + m[0].length
  }
  textAndProblems(src.slice(last))
  return out
}

// A sentence of the book, as HTML: escaped, with its *italics*.
export const bookText = (s: string) => esc(s).replace(/\*([^*]+)\*/g, '<i>$1</i>')

// The learner's own message: plain text, and any answer they sent from a
// sentence to tap, a number line or a graph, drawn again.
export function mine(src: string): Array<{ kind: 'plain' | 'show' | 'blanks' | Plot; text: string }> {
  const out: Array<{ kind: 'plain' | 'show' | 'blanks' | Plot; text: string }> = []
  let last = 0
  for (const m of src.matchAll(ECHO)) {
    if (src.slice(last, m.index).trim()) out.push({ kind: 'plain', text: src.slice(last, m.index).trim() })
    out.push({ kind: m[1] as 'show' | 'blanks' | Plot, text: m[2].trim() })
    last = m.index! + m[0].length
  }
  if (src.slice(last).trim()) out.push({ kind: 'plain', text: src.slice(last).trim() })
  return out
}
