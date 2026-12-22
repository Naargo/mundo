// Pictures of numbers, for math: a number line and a graph. The tutor writes
// a marker on a line of its own, and the app draws it:
//   {{numberline: 0..2 by 1/4 | 1/2; A: 5/4}}
//   {{graph: -5..5 | y = 2x + 1; P: (1, 3)}}
// The first part is the range (the graph's window); after it, the things to
// draw, separated by ; (a number line also takes ,). A thing with a name
// (A: 5/4) shows the name; without one it shows its value, its
// coordinates or its equation, so the tutor names it to ask what it is.
// A tap shows a spot's value (a hover too, on a computer) and puts the spot
// in the message box as a chip (lib/picked.svelte.ts). A task before the
// range asks them to place points:
//   {{numberline: Put 3/4 on the line | 0..2 by 1/4}}
//   {{graph: Plot (2, -1) | -5..5}}
// and while it's live, the spots they place show no values. What they send
// comes back as the same marker without the task, their spots in stars, the
// way a picked word comes back, then anything they typed:
//   {{numberline: 0..2 by 1/4 | *3/4*}}
//   {{graph: -5..5 | y = x^2 - 2x; *(1, -1)*}}
//   why is it flat here?
// The app never grades: the tutor reads the answer like anything typed.

// ---- exact numbers, so 0..2 by 1/4 lands on 3/4 and not 0.7500001

export interface Q {
  n: number
  d: number
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))
export function q(n: number, d = 1): Q {
  if (d < 0) (n = -n), (d = -d)
  const g = gcd(n, d) || 1
  return { n: n / g, d: d / g }
}
export const add = (a: Q, b: Q) => q(a.n * b.d + b.n * a.d, a.d * b.d)
export const mul = (a: Q, k: number) => q(a.n * k, a.d)
export const sub = (a: Q, b: Q) => add(a, mul(b, -1))
export const val = (a: Q) => a.n / a.d
export const eq = (a: Q, b: Q) => a.n === b.n && a.d === b.d

const MINUS = /[\u2212\u2013]/g // a minus sign or an en dash, typed for minus
// 3, -2, 0.25, 3/4, -5/4, 1 1/2. Returns the number and how many decimal
// places it was written with (undefined for a fraction or a whole number).
export function num(s: string): { v: Q; dec?: number } | null {
  s = s.trim().replace(MINUS, '-')
  let m = s.match(/^([+-]?)(\d+)\s+(\d+)\/(\d+)$/)
  if (m && Number(m[4])) {
    const v = q(Number(m[2]) * Number(m[4]) + Number(m[3]), Number(m[4]))
    return { v: m[1] === '-' ? mul(v, -1) : v }
  }
  m = s.match(/^([+-]?)(\d+)\/(\d+)$/)
  if (m && Number(m[3])) return { v: q((m[1] === '-' ? -1 : 1) * Number(m[2]), Number(m[3])) }
  m = s.match(/^([+-]?)(\d*)(?:\.(\d+))?$/)
  if (m && (m[2] || m[3])) {
    const dec = m[3]?.length ?? 0
    const v = q(Number(`${m[2] || 0}${m[3] ?? ''}`), 10 ** dec)
    return { v: m[1] === '-' ? mul(v, -1) : v, dec: dec || undefined }
  }
  return null
}

// A number the way the tutor would write it: as a decimal on a line counted
// in decimals, otherwise a whole number or a fraction in lowest terms (5/4,
// not 1 1/4: the tutor can say it the other way).
export function fmt(v: Q, dec?: number): string {
  if (dec) return String(Number(val(v).toFixed(dec)))
  return v.d === 1 ? String(v.n) : `${v.n}/${v.d}`
}

// ---- ranges: 0..2, 0 to 2, -5..5 by 1/2

export interface Axis {
  from: Q
  to: Q
  step: Q
  dec?: number // counted in decimals
  ticks: Q[]
}
const MAX_TICKS = 400
export function axis(s: string): Axis | null {
  const m = s.trim().match(/^(.+?)\s*(?:\.\.|\bto\b)\s*(.+?)(?:\s+by\s+(.+))?$/)
  if (!m) return null
  const a = num(m[1])
  const b = num(m[2])
  const st = m[3] ? num(m[3]) : { v: q(1) }
  if (!a || !b || !st || st.v.n <= 0 || val(b.v) <= val(a.v)) return null
  const count = (val(b.v) - val(a.v)) / val(st.v)
  if (count > MAX_TICKS) return null
  const ticks: Q[] = []
  for (let t = a.v; val(t) <= val(b.v) + 1e-9; t = add(t, st.v)) ticks.push(t)
  const dec = Math.max(a.dec ?? 0, b.dec ?? 0, st.dec ?? 0) || undefined
  return { from: a.v, to: b.v, step: st.v, dec, ticks }
}

// The tick nearest a value, for snapping a tap.
export function snap(ax: Axis, x: number): Q {
  const k = Math.round((x - val(ax.from)) / val(ax.step))
  const max = ax.ticks.length - 1
  return ax.ticks[Math.max(0, Math.min(max, k))]
}

// A name and the rest: "A: 5/4". Stars mark the learner's own: *3/4*.
function named(s: string): { src: string; label?: string; body: string; mine: boolean } {
  const src = s.trim()
  let body = src
  const star = body.match(/^\*(.+)\*$/)
  const mine = !!star
  if (star) body = star[1].trim()
  const m = body.match(/^([^:()=]{1,12}):\s*(.+)$/)
  return m ? { src, label: m[1].trim(), body: m[2].trim(), mine } : { src, body, mine }
}

// ---- the number line

export interface LinePoint {
  src: string // as written, to send back unchanged
  at: Q
  label?: string
  mine: boolean
}
export interface LineSpec {
  task?: string
  range: string
  ax: Axis
  points: LinePoint[]
}

// The task, if any, the range, and what to draw, from a marker's body.
function split(body: string, isRange: (s: string) => boolean) {
  const parts = body.split('|').map((p) => p.trim())
  const at = isRange(parts[0]) ? 0 : parts.length > 1 && isRange(parts[1]) ? 1 : -1
  if (at < 0) return null
  return { task: at ? parts[0] : undefined, range: parts[at], rest: parts.slice(at + 1).join(';') }
}

export function numberline(body: string): LineSpec | null {
  const s = split(body, (p) => !!axis(p))
  if (!s) return null
  const ax = axis(s.range)!
  const points: LinePoint[] = []
  for (const bit of s.rest.split(/[;,](?![^(]*\))/)) {
    if (!bit.trim()) continue
    const n = named(bit)
    const v = num(n.body)
    if (v) points.push({ src: n.src, at: v.v, label: n.label, mine: n.mine })
  }
  return { task: s.task, range: s.range, ax, points }
}

// mine: the learner's spots, as written (3/4, A: 5/4).
export function encodeLine(spec: LineSpec, mine: string[]): string {
  const items = [...spec.points.filter((p) => !p.mine).map((p) => p.src), ...mine.map((m) => `*${m}*`)]
  return `{{numberline: ${spec.range}${items.length ? ` | ${items.join('; ')}` : ''}}}`
}

// ---- the graph

export interface Curve {
  kind: 'curve'
  src: string
  label?: string
  text: string // the equation as written, shown when it has no name
  over: 'x' | 'y' // the variable it runs over: x for y = f(x), y for x = f(y)
  f: (t: number) => number
}
export interface GraphPoint {
  kind: 'point'
  src: string
  label?: string
  x: Q
  y: Q
  mine: boolean
}
export interface GraphSpec {
  task?: string
  range: string
  x: Axis
  y: Axis
  curves: Curve[]
  points: GraphPoint[]
}

// -5..5 for both axes, or x -5..5, y 0..10 by 2.
function window(s: string): { x: Axis; y: Axis } | null {
  const m = s.trim().match(/^x\s*:?\s*(.+?)(?:\s*[,;]\s*|\s+)y\s*:?\s*(.+)$/)
  if (m) {
    const x = axis(m[1])
    const y = axis(m[2])
    return x && y ? { x, y } : null
  }
  const both = axis(s)
  return both ? { x: both, y: both } : null
}

const COORD = /^\(\s*([^,()]+?)\s*[,;]\s*([^,()]+?)\s*\)$/

export function graph(body: string): GraphSpec | null {
  const s = split(body, (p) => !!window(p))
  if (!s) return null
  const { x, y } = window(s.range)!
  const curves: Curve[] = []
  const points: GraphPoint[] = []
  for (const bit of s.rest.split(';')) {
    if (!bit.trim()) continue
    const n = named(bit)
    const c = n.body.match(COORD)
    if (c) {
      const px = num(c[1])
      const py = num(c[2])
      if (px && py) points.push({ kind: 'point', src: n.src, label: n.label, x: px.v, y: py.v, mine: n.mine })
      continue
    }
    const e = n.body.match(/^(y|[fgh]\s*\(\s*x\s*\)|x)\s*=\s*(.+)$/)
    if (!e) continue
    const over = e[1] === 'x' ? 'y' : 'x'
    const f = compile(e[2], over)
    if (f) curves.push({ kind: 'curve', src: n.src, label: n.label, text: n.body, over, f })
  }
  return { task: s.task, range: s.range, x, y, curves, points }
}

export const coord = (p: { x: Q; y: Q }, xd?: number, yd?: number) => `(${fmt(p.x, xd)}, ${fmt(p.y, yd)})`

// A number worked out on a curve, rounded to a sensible number of places
// for a step of this size: 0.1 for a step of 1, 0.01 for a step of 0.1.
export function round(v: number, step: number, finer = 10): string {
  const d = Math.max(0, Math.ceil(-Math.log10(step / finer) - 1e-9))
  return String(Number(v.toFixed(d)))
}

// mine: the learner's spots, as written ((1, -1), P: (1, 3)).
export function encodeGraph(spec: GraphSpec, mine: string[]): string {
  const items = [...spec.curves.map((c) => c.src), ...spec.points.filter((p) => !p.mine).map((p) => p.src), ...mine.map((m) => `*${m}*`)]
  return `{{graph: ${spec.range}${items.length ? ` | ${items.join('; ')}` : ''}}}`
}

// ---- expressions: 2x + 1, x^2 - 3, (x+1)(x-2), 1/x, sqrt(x), 3sin(x), 2^x

type Fn = (t: number) => number
const FUNCS: Record<string, (a: number) => number> = {
  sqrt: Math.sqrt,
  abs: Math.abs,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  ln: Math.log,
  log: Math.log10,
  exp: Math.exp,
}
const CONSTS: Record<string, number> = { pi: Math.PI, π: Math.PI, e: Math.E }

export function compile(src: string, v: 'x' | 'y'): Fn | null {
  const toks =
    src
      .replace(MINUS, '-')
      .replace(/[×·]/g, '*')
      .replace(/÷/g, '/')
      .replace(/²/g, '^2')
      .replace(/³/g, '^3')
      .replace(/√/g, 'sqrt')
      .match(/\d*\.?\d+|[a-zπ]+|[-+*/^()]|\S/gi) ?? []
  // A run of letters is names and letters multiplied: 2pix is 2·pi·x, xsin(x) is x·sin(x).
  const NAMES = [...Object.keys(FUNCS), ...Object.keys(CONSTS)].sort((a, b) => b.length - a.length)
  const tokens: string[] = []
  for (const tok of toks) {
    let t = tok.toLowerCase()
    if (!/^[a-zπ]+$/.test(t)) {
      tokens.push(t)
      continue
    }
    while (t) {
      const name = NAMES.find((n) => t.startsWith(n)) ?? t[0]
      tokens.push(name)
      t = t.slice(name.length)
    }
  }
  let i = 0
  const peek = () => tokens[i]
  const starts = (t: string | undefined) => t !== undefined && (/^[\d.]/.test(t) || t === '(' || t === v || t in FUNCS || t in CONSTS)
  function expr(): Fn {
    let a = term()
    while (peek() === '+' || peek() === '-') {
      const op = tokens[i++]
      const l = a
      const r = term()
      a = op === '+' ? (t) => l(t) + r(t) : (t) => l(t) - r(t)
    }
    return a
  }
  function term(): Fn {
    let a = unary()
    for (;;) {
      const t = peek()
      if (t === '*' || t === '/') {
        i++
        const l = a
        const r = unary()
        a = t === '*' ? (x) => l(x) * r(x) : (x) => l(x) / r(x)
      } else if (starts(t)) {
        const l = a
        const r = power()
        a = (x) => l(x) * r(x)
      } else return a
    }
  }
  function unary(): Fn {
    if (peek() === '-') {
      i++
      const a = unary()
      return (t) => -a(t)
    }
    if (peek() === '+') {
      i++
      return unary()
    }
    return power()
  }
  function power(): Fn {
    const a = atom()
    if (peek() !== '^') return a
    i++
    const b = unary()
    return (t) => a(t) ** b(t)
  }
  function atom(): Fn {
    const t = tokens[i++]
    if (t === undefined) throw new Error('end')
    if (/^[\d.]/.test(t)) {
      const n = Number(t)
      if (Number.isNaN(n)) throw new Error(t)
      return () => n
    }
    if (t === v) return (x) => x
    if (t in CONSTS) {
      const c = CONSTS[t]
      return () => c
    }
    if (t in FUNCS) {
      const f = FUNCS[t]
      const a = peek() === '(' ? atom() : power()
      return (x) => f(a(x))
    }
    if (t === '(') {
      const a = expr()
      if (tokens[i++] !== ')') throw new Error(')')
      return a
    }
    throw new Error(t)
  }
  try {
    const f = expr()
    return i === tokens.length ? f : null
  } catch {
    return null
  }
}
