// The math box's model (components/MathBox.svelte): one message of text with
// runs of math in it, written in a single box. ∑ switches math on and off
// at the caret. In math, / makes what was just typed the top of a fraction,
// ^ starts a power, a space or → steps out of either, and words like sqrt,
// pi and sin become their symbols. The message goes out as text with each
// run of math in \( ... \), the LaTeX the tutor reads and writes, and comes
// back from that text (a saved draft, a message that failed to send).

export type Atom =
  | { t: 'tx'; c: string } // a character of text
  | { t: 'ch'; c: string; k: 'num' | 'var' | 'op' | 'fn' | 'sym'; tex?: string } // a character of math
  | { t: 'frac'; num: Atom[]; den: Atom[] }
  | { t: 'sup' | 'sqrt' | 'math'; body: Atom[] }

const kids = (n: Atom): Atom[][] => (n.t === 'frac' ? [n.num, n.den] : n.t === 'sup' || n.t === 'sqrt' || n.t === 'math' ? [n.body] : [])

const GREEK: Record<string, [string, string]> = {
  alpha: ['α', '\\alpha'],
  beta: ['β', '\\beta'],
  gamma: ['γ', '\\gamma'],
  delta: ['δ', '\\delta'],
  Delta: ['Δ', '\\Delta'],
  theta: ['θ', '\\theta'],
  lambda: ['λ', '\\lambda'],
  mu: ['μ', '\\mu'],
  sigma: ['σ', '\\sigma'],
  omega: ['ω', '\\omega'],
  pi: ['π', '\\pi'],
}
const FNS = ['sin', 'cos', 'tan', 'log', 'ln']
const WORDS = ['sqrt', ...Object.keys(GREEK), ...FNS].sort((a, b) => b.length - a.length)
const TYPED: Record<string, string> = { '*': '×', '-': '−' }
const TEX: Record<string, string> = { '×': '\\times', '÷': '\\div', '−': '-', '≤': '\\le', '≥': '\\ge', '≠': '\\ne', '·': '\\cdot', '%': '\\%' }
const FROM_TEX: Record<string, string> = { times: '×', div: '÷', le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', cdot: '·' }
// Operators get a little room, and a line may break after them.
const SPACED = '=+−×÷<>≤≥≠'

const ch = (c: string): Atom => ({ t: 'ch', c, k: /[0-9.]/.test(c) ? 'num' : /\p{L}/u.test(c) ? 'var' : 'op' })
const sym = (w: string): Atom => ({ t: 'ch', k: 'sym', c: GREEK[w][0], tex: GREEK[w][1] })

// Whether an atom can end an expression, so a word after it is prose.
const ended = (n?: Atom) => !!n && (n.t !== 'ch' ? n.t !== 'tx' && n.t !== 'math' : n.k === 'num' || n.k === 'var' || n.k === 'sym' || n.c === ')')

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export class MathDoc {
  doc: Atom[] = []
  spaced = false // the last thing typed in math was a space
  cur: { list: Atom[]; i: number } = { list: this.doc, i: 0 }

  // Where a list sits: the box that holds it, and that box's list and index.
  owner(target: Atom[], list = this.doc): { node: Atom; list: Atom[]; j: number } | null {
    for (let j = 0; j < list.length; j++) {
      for (const c of kids(list[j])) {
        if (c === target) return { node: list[j], list, j }
        const o = this.owner(target, c)
        if (o) return o
      }
    }
    return null
  }
  get inMath() {
    return this.cur.list !== this.doc
  }
  get empty() {
    return !this.doc.length
  }

  private put(...nodes: Atom[]) {
    this.cur.list.splice(this.cur.i, 0, ...nodes)
    this.cur.i += nodes.length
  }
  private enter(list: Atom[], end = false) {
    this.cur = { list, i: end ? list.length : 0 }
  }

  right() {
    const { list, i } = this.cur
    if (i < list.length) {
      const k = kids(list[i])
      if (k.length) this.enter(k[0])
      else this.cur.i++
    } else this.out(list)
  }
  // Step out of a box to the right: from the top of a fraction to its
  // bottom, from anything else to just after the box.
  private out(list: Atom[]) {
    const o = this.owner(list)
    if (!o) return
    const k = kids(o.node)
    const n = k.indexOf(list)
    if (n < k.length - 1) this.enter(k[n + 1])
    else this.cur = { list: o.list, i: o.j + 1 }
  }
  left() {
    const { list, i } = this.cur
    if (i > 0) {
      const k = kids(list[i - 1])
      if (k.length) this.enter(k[k.length - 1], true)
      else this.cur.i--
      return
    }
    const o = this.owner(list)
    if (!o) return
    const k = kids(o.node)
    const n = k.indexOf(list)
    if (n > 0) this.enter(k[n - 1], true)
    else this.cur = { list: o.list, i: o.j }
  }
  back() {
    const { list, i } = this.cur
    if (i > 0) {
      const p = list[i - 1]
      const k = kids(p)
      // Backspace after a box goes into it; an empty box just goes.
      if (k.some((l) => l.length)) this.enter(k[k.length - 1], true)
      else {
        list.splice(i - 1, 1)
        this.cur.i--
      }
      return
    }
    const o = this.owner(list)
    if (!o) return
    const k = kids(o.node)
    const n = k.indexOf(list)
    // At the start of an empty bottom, the fraction goes and its top stays:
    // 1/ and a backspace is 1 again.
    if (n > 0 && !list.length) {
      const top = k.slice(0, n).flat()
      o.list.splice(o.j, 1, ...top)
      this.cur = { list: o.list, i: o.j + top.length }
      return
    }
    if (n > 0) return this.enter(k[n - 1], true)
    if (o.node.t === 'math') {
      if (!list.length) o.list.splice(o.j, 1)
      this.cur = { list: o.list, i: o.j }
      return
    }
    // At the start of a box: take the box away and keep what was in it.
    o.list.splice(o.j, 1, ...k.flat())
    this.cur = { list: o.list, i: o.j }
  }

  // The fraction takes what was just typed as its top: a number, a letter
  // (with its power), a box, or a group in brackets, whose brackets go.
  fraction() {
    if (!this.inMath) this.toggle()
    const { list, i } = this.cur
    let j = i
    let num: Atom[] = []
    const at = (x: number) => list[x] as Atom & { c?: string; k?: string }
    if (i > 0 && at(i - 1).c === ')') {
      let d = 0
      for (let s = i - 1; s >= 0; s--) {
        if (at(s).c === ')') d++
        else if (at(s).c === '(' && --d === 0) {
          num = list.slice(s + 1, i - 1)
          j = s
          break
        }
      }
    } else {
      while (j > 0 && list[j - 1].t === 'sup') j--
      const b = j > 0 ? at(j - 1) : null
      if (b?.k === 'num') while (j > 0 && at(j - 1).k === 'num') j--
      else if (b && (b.k === 'var' || b.k === 'sym' || b.t === 'frac' || b.t === 'sqrt')) j--
      else j = i
      num = list.slice(j, i)
    }
    list.splice(j, i - j)
    const f: Atom = { t: 'frac', num, den: [] }
    this.cur = { list, i: j }
    this.put(f)
    this.enter(num.length ? f.den : f.num)
  }
  box(t: 'sup' | 'sqrt') {
    if (!this.inMath) this.toggle()
    const b: Atom = { t, body: [] }
    this.put(b)
    this.enter(b.body)
  }
  symbol(w: string) {
    if (!this.inMath) this.toggle()
    this.put(sym(w))
  }

  // sqrt, pi, sin: the letters just typed become the symbol.
  private word() {
    const { list, i } = this.cur
    let s = ''
    for (let j = i - 1; j >= 0; j--) {
      const a = list[j]
      if (a.t !== 'ch' || a.k !== 'var') break
      s = a.c + s
    }
    const w = WORDS.find((w) => s.endsWith(w))
    if (!w) return
    list.splice(i - w.length, w.length)
    this.cur.i -= w.length
    if (w === 'sqrt') this.box('sqrt')
    else if (GREEK[w]) this.put(sym(w))
    else this.put({ t: 'ch', k: 'fn', c: w })
  }

  type(c: string) {
    if (!this.inMath) return this.put({ t: 'tx', c })
    if (c === '\n') return
    if (c === ' ') {
      // A space steps out of a fraction or a power; between atoms it's
      // nothing, and a second space in a row steps out of math altogether,
      // leaving a space in the text.
      const top = this.owner(this.cur.list)?.node.t === 'math'
      if (top && this.spaced) {
        this.toggle()
        this.put({ t: 'tx', c: ' ' })
        this.spaced = false
      } else {
        if (!top) this.out(this.cur.list)
        this.spaced = true
      }
      return
    }
    // A word after a space, when what came before the space finished an
    // expression (a number, a letter, a bracket, a fraction), is text
    // again: "2 omelets", "\frac{2}{3} each". After an operator it's still
    // math: "x + y".
    if (this.spaced && /\p{L}/u.test(c) && this.owner(this.cur.list)?.node.t === 'math' && ended(this.cur.list[this.cur.i - 1])) {
      this.toggle()
      this.put({ t: 'tx', c: ' ' }, { t: 'tx', c })
      this.spaced = false
      return
    }
    this.spaced = false
    if (c === '/') return this.fraction()
    if (c === '^') return this.box('sup')
    const p = this.cur.list[this.cur.i - 1]
    if (c === '=' && p?.t === 'ch' && '<>!'.includes(p.c)) {
      p.c = ({ '<': '≤', '>': '≥', '!': '≠' } as Record<string, string>)[p.c]
      return
    }
    this.put(ch(TYPED[c] ?? c))
    if (/\p{L}/u.test(c)) this.word()
  }

  // ∑: start a run of math at the caret, or step out of the one we're in.
  toggle() {
    if (!this.inMath) {
      const m: Atom = { t: 'math', body: [] }
      this.put(m)
      this.enter(m.body)
      return
    }
    let o = this.owner(this.cur.list)!
    while (o.list !== this.doc) o = this.owner(o.list)!
    const body = (o.node as { body: Atom[] }).body
    if (!body.length) {
      this.doc.splice(o.j, 1)
      this.cur = { list: this.doc, i: o.j }
    } else this.cur = { list: this.doc, i: o.j + 1 }
  }

  // The text as a plain field holds it, one character per atom of the
  // message, with each run of math as one \ufffc. While they type text,
  // the box mirrors it into a real field so the phone's autocorrect and
  // suggestions see their words (MathBox.svelte).
  mirror(): string {
    return this.doc.map((n) => (n.t === 'tx' ? n.c : '\ufffc')).join('')
  }
  // Characters from..to of the mirror become text (a run of math inside
  // them goes too).
  replace(from: number, to: number, text: string) {
    this.doc.splice(from, to - from, ...[...text.replace(/\ufffc/g, '')].map((c): Atom => ({ t: 'tx', c })))
    this.cur = { list: this.doc, i: from + text.length }
  }
  moveTo(i: number) {
    this.cur = { list: this.doc, i: Math.max(0, Math.min(i, this.doc.length)) }
  }
  get before(): Atom | undefined {
    return this.cur.list[this.cur.i - 1]
  }
  get after(): Atom | undefined {
    return this.cur.list[this.cur.i]
  }

  clear() {
    this.doc = []
    this.cur = { list: this.doc, i: 0 }
  }

  // Drawing, as HTML. Every atom knows its list and index, so a tap can put
  // the caret next to it (place()).
  #ids = new Map<Atom[], number>()
  draw(caret: string): string {
    this.#ids = new Map()
    return this.list(this.doc, caret)
  }
  private at(l: Atom[], i: number) {
    let n = this.#ids.get(l)
    if (n === undefined) this.#ids.set(l, (n = this.#ids.size))
    return `data-l="${n}" data-i="${i}"`
  }
  private list(list: Atom[], caret: string): string {
    const here = (i: number) => (this.cur.list === list && this.cur.i === i ? caret : '')
    if (!list.length && list !== this.doc) return `<span class="ph" ${this.at(list, 0)}>${here(0)}</span>`
    return list.map((n, i) => here(i) + this.atom(n, list, i, caret)).join('') + here(list.length)
  }
  private atom(n: Atom, l: Atom[], i: number, caret: string): string {
    const a = this.at(l, i)
    switch (n.t) {
      case 'tx':
        return `<span ${a}>${esc(n.c)}</span>`
      case 'ch':
        if (n.k === 'var' || n.k === 'sym') return `<i ${a}>${esc(n.c)}</i>`
        if (n.k === 'fn') return `<span class="fn" ${a}>${n.c}</span>`
        if (SPACED.includes(n.c)) return `<span class="op" ${a}>${esc(n.c)}</span>\u200b`
        return `<span ${a}>${esc(n.c)}</span>${n.c === ',' ? '\u200b' : ''}`
      case 'frac':
        return `<span class="frac" ${a}><span class="num">${this.list(n.num, caret)}</span><span class="den">${this.list(n.den, caret)}</span></span>`
      case 'sup':
        return `<sup ${a}>${this.list(n.body, caret)}</sup>`
      case 'sqrt':
        return `<span class="sqrt" ${a}><span class="rad">√</span><span class="und">${this.list(n.body, caret)}</span></span>`
      case 'math':
        return `<span class="mrun" ${a}>${this.list(n.body, caret)}</span>`
    }
  }
  // Put the caret by the atom a tap landed on: before it, or after if the
  // tap was on its right half.
  place(l: number, i: number, after: boolean) {
    const list = [...this.#ids.keys()][l]
    if (!list) return
    this.cur = { list, i: Math.min(list.length, i + (after ? 1 : 0)) }
  }
  end() {
    this.cur = { list: this.doc, i: this.doc.length }
  }

  // What the tutor reads: text, with each run of math in \( \).
  toString(): string {
    return this.doc
      .map((n) => (n.t === 'tx' ? n.c : n.t === 'math' && n.body.length ? `\\(${latex(n.body)}\\)` : ''))
      .join('')
  }

  // And back: a saved draft, or a message that didn't send.
  static parse(text: string): MathDoc {
    const d = new MathDoc()
    let last = 0
    for (const m of text.matchAll(/\\\(([\s\S]*?)\\\)/g)) {
      for (const c of text.slice(last, m.index)) d.doc.push({ t: 'tx', c })
      d.doc.push({ t: 'math', body: new Reader(m[1]).list() })
      last = m.index! + m[0].length
    }
    for (const c of text.slice(last)) d.doc.push({ t: 'tx', c })
    d.end()
    return d
  }
}

function latex(list: Atom[]): string {
  let s = ''
  for (const n of list) {
    let p = ''
    if (n.t === 'ch') p = n.k === 'fn' ? `\\${n.c}` : (n.tex ?? TEX[n.c] ?? n.c)
    else if (n.t === 'frac') p = `\\frac{${latex(n.num)}}{${latex(n.den)}}`
    else if (n.t === 'sup') p = `^{${latex(n.body)}}`
    else if (n.t === 'sqrt') p = `\\sqrt{${latex(n.body)}}`
    // A command like \times needs a space before a letter that follows it.
    if (/\\[a-zA-Z]+$/.test(s) && /^[a-zA-Z]/.test(p)) s += ' '
    s += p
  }
  return s
}

// Reads back the LaTeX the box writes (and a little more, so a hand-typed
// \frac12 or x^2 comes back too). Anything it doesn't know stays as its
// characters.
class Reader {
  i = 0
  s: string
  constructor(s: string) {
    this.s = s
  }
  list(stop = ''): Atom[] {
    const out: Atom[] = []
    while (this.i < this.s.length && this.s[this.i] !== stop) {
      const c = this.s[this.i]
      if (c === ' ') this.i++
      else if (c === '\\') out.push(...this.command())
      else if (c === '^') {
        this.i++
        out.push({ t: 'sup', body: this.arg() })
      } else if (c === '{') {
        this.i++
        out.push(...this.list('}'))
        this.i++
      } else {
        this.i++
        out.push(ch(c === '-' ? '−' : c))
      }
    }
    return out
  }
  private arg(): Atom[] {
    while (this.s[this.i] === ' ') this.i++
    if (this.s[this.i] === '{') {
      this.i++
      const l = this.list('}')
      this.i++
      return l
    }
    if (this.s[this.i] === '\\') return this.command()
    const c = this.s[this.i++]
    return c ? [ch(c)] : []
  }
  private command(): Atom[] {
    const m = this.s.slice(this.i).match(/^\\([a-zA-Z]+|.)/)!
    this.i += m[0].length
    const w = m[1]
    if (w === 'frac') return [{ t: 'frac', num: this.arg(), den: this.arg() }]
    if (w === 'sqrt') return [{ t: 'sqrt', body: this.arg() }]
    if (GREEK[w]) return [sym(w)]
    if (FNS.includes(w)) return [{ t: 'ch', k: 'fn', c: w }]
    if (FROM_TEX[w]) return [ch(FROM_TEX[w])]
    if (w === 'left' || w === 'right') return []
    return [...w].map(ch)
  }
}
