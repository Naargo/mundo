// Familiarity on the concept graph. The plan is the Portuguese course's
// graph (courses/portuguese/src/content/concepts.ts) plus Mundo's overlay
// (graph/overlay.json) plus words Haiku adds as learners meet them
// (graph_nodes). After each reply the judge reads the learner's new
// messages: the form index finds the cells in them for free, and Haiku says
// for each whether they built it, echoed the tutor, or got it wrong, which
// grammar the message shows on its own, and what Portuguese the graph
// doesn't have yet. Levels are worked out from that evidence when read.
//
// Extending the graph past the beginning is Opus's job, done by hand into
// the overlay and reviewed: the runtime only adds words. When a learner
// reaches most of the map, the tutor is told and Eli gets an email.
import { concepts as courseConcepts } from '../../courses/portuguese/src/content/concepts'
import overlay from '../graph/overlay.json'
import parallels from '../graph/parallels.json'
import { type Cell, type Overlay, fold, formIndex, withOverlay } from './forms'
import { WORKHORSE, complete } from './model'
import { type NotifyEnv, notify } from './notify'

export interface Node {
  id: string
  kind: string
  name: string
  requires: string[]
  words?: string[]
  forms?: Record<string, string[]>
  pos?: string
  topic?: string
}

const BASE: Node[] = withOverlay(courseConcepts as unknown as Node[], overlay as unknown as Overlay) as Node[]
// The form keys a word may use: the ones the course's own words use (plural-s,
// adj-gender, the verb tenses), not every grammar id.
const FORM_KEYS = new Set(BASE.flatMap((n) => Object.keys(n.forms ?? {})))
const isGrammar = (n: Node) => n.kind === 'grammar' || n.kind === 'pattern'
// Sounds, stress and cognate patterns can't be seen in typed messages, so
// they don't count toward reaching the map.
const tracked = (n: Node) => isGrammar(n) && !/^(sound-|stress-|cognate-)/.test(n.id)

async function graph(db: D1Database, lang: string) {
  const extra = (await db.prepare('SELECT node FROM graph_nodes WHERE lang = ?').bind(lang).all<{ node: string }>()).results.map((r) => clean(JSON.parse(r.node) as Node))
  const nodes = [...BASE, ...extra]
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const index = formIndex(nodes)
  KNOWN = new Set(index.folded.keys())
  return { nodes, byId, index }
}
type Graph = Awaited<ReturnType<typeof graph>>

const PASSAGE = /<passage[\s\S]*?<\/passage>/g
const TOKEN = /[\p{L}]+(?:-[\p{L}]+)*/gu
const bounded = (ph: string) => new RegExp(`(?<![\\p{L}])${ph.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'giu')

// The cells the index finds in a text: phrases first (se faz favor), then
// single words, with accents or without.
function find(index: Graph['index'], text: string): Array<{ form: string; cells: Cell[]; noAccent: boolean }> {
  let low = text.toLowerCase()
  const out: Array<{ form: string; cells: Cell[]; noAccent: boolean }> = []
  const phrases = [...index.exact.keys()].filter((k) => k.includes(' ')).sort((a, b) => b.length - a.length)
  for (const ph of phrases) {
    const re = bounded(ph)
    if (re.test(low)) {
      out.push({ form: ph, cells: index.exact.get(ph)!, noAccent: false })
      low = low.replace(re, ' ')
    }
  }
  for (const t of low.match(TOKEN) ?? []) {
    const hit = index.exact.get(t)
    if (hit) out.push({ form: t, cells: hit, noAccent: false })
    else if (index.folded.get(fold(t))) out.push({ form: t, cells: index.folded.get(fold(t))!, noAccent: true })
  }
  return out
}

const localDay = (ms: number, tz: string | null) => {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: tz ?? 'Europe/Lisbon', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms))
  } catch {
    return new Date(ms).toISOString().slice(0, 10)
  }
}

const JUDGE = (grammar: Node[]) => `You track what a learner of European Portuguese can do, from their messages in a chat with their tutor. For each numbered message you get the tutor's message just before it, the learner's message, and the cells our index found in it. A cell is a word crossed with the grammar that makes the form: comer × past-er-ir for "comi", queria-polite × word for the polite "queria".

For each found cell (by its number i), say:
- "built": they produced it themselves, right for what they meant.
- "echo": they repeated it from the tutor's message just before (copying, or saying it back to practise).
- "wrong": this word itself is the wrong form or the wrong word for what they meant (quero for queres, um for uma, the infinitive for the conjugated verb); put the right form of this word in "fix". If this word is right and the mistake is elsewhere in the message, this cell is "built" and the mistake goes on its own cell. A typo or a missing accent that leaves the word recognizable (agua, iogurt, cafe) is not wrong: it's "built" (or "echo"), with the spelling in "fix".
- "skip": it isn't this cell here. A form that fits two cells counts only for the one they meant: "queria" as a polite request is queria-polite, not querer × imperfect, unless they mean the past. Also skip words they only quote to ask about ("what does faz mean?") and English words that happen to look Portuguese.

Then list what else the message shows:
- "grammar": concepts from the list below that the message shows on its own terms, beyond the cells: pronoun-drop when they write "quero" without eu, gostar-de when they write "gosto de", adj-gender when an adjective agrees. Same verdicts (built, echo, wrong with fix). Only what the message clearly shows.
- "other": Portuguese words they wrote that no found cell covers: the form as written, its dictionary form ("lemma"), and "built", "echo" or "wrong" with "fix", by the same rules. "iogurt" is lemma "iogurte", built, fix "iogurte". Leave out names, and English words written as English (a shopping list in English isn't an attempt at Portuguese, so "apples" is not a wrong "maçãs"). A Spanish or Brazilian form they wrote as Portuguese ("una", "você" in direct address) is wrong, with Portugal's form as the fix.

- "claims": things they say they already know ("I learned the past tense at school", "I know the numbers"), as concept ids from the list below with their words in "note". Only what they say about themselves, not what they show.
- "languages": other languages they say they know some of, as codes: "pt-BR" for Brazilian Portuguese, "es" for Spanish, and so on.

Grammar concepts:
${grammar.map((g) => `${g.id} | ${g.name}`).join('\n')}

Reply with JSON only, one entry per message: [{"n": 1, "cells": [{"i": 0, "v": "built"}], "grammar": [{"id": "pronoun-drop", "v": "built"}], "other": [{"form": "iogurt", "lemma": "iogurte", "v": "built", "fix": "iogurte"}], "claims": [{"id": "past-ar", "note": "learned the past tense at school"}], "languages": ["pt-BR"]}]. Leave out any list that would be empty.`

const EXTEND = (grammar: Node[]) => `You extend a concept graph for a European Portuguese (Portugal, not Brazil) course with word nodes. Each node: {"id": the dictionary form, "kind": "word", "name": "word - English meaning", "pos": "noun" | "verb" | "adj" | "adv" | "other", "gender": "m" or "f" for nouns, "requires": [], "frequency": 1-5, "complexity": 1-5, "topic": a word or two, "forms": {...}}. forms are keyed by the grammar concept that makes each form available, and every value is a list of single words: "base" is the dictionary form; every other key must be one of: ${[...FORM_KEYS].join(', ')}. No articles in forms. A noun's plural goes under "plural-s"; an adjective's feminine under "adj-gender"; a verb's present under its conjugation's present (verb-ar-present, verb-er-present, verb-ir-present), its past under past-ar or past-er-ir, its imperfect under imperfect. Portugal's spelling (1990 agreement) and conjugations, tu forms included. A verb that takes a preposition (precisar de, gostar de) requires the concept for it when there is one. Give one node per dictionary form, even if you were given several of its forms. Leave out names and anything that isn't a Portuguese word.

Grammar ids:
${grammar.map((g) => `${g.id} | ${g.name}`).join('\n')}

Reply with a JSON array of nodes only.`

const json = <T>(text: string): T | null => {
  try {
    return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, '').trim()) as T
  } catch {
    return null
  }
}

type Verdict = 'built' | 'echo' | 'wrong' | 'skip'

// A "wrong" whose fix is the same word, give or take accents and case, is a
// spelling slip or a mistake filed on the wrong word: it counts as built.
// So is a typo: a word of five letters or more, within two letters of the fix,
// that isn't itself a form the graph knows (iogurt, sprmercado). A real form
// in the wrong place (queres for quero) and a short slip (una) stay wrong.
function distance(a: string, b: string): number {
  const d = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0]
    d[0] = i
    for (let j = 1; j <= b.length; j++) {
      const t = d[j]
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = t
    }
  }
  return d[b.length]
}
let KNOWN: Set<string> = new Set()
function noop(v: Verdict, form: string, fix?: string): Verdict {
  if (v !== 'wrong') return v
  const a = fold(form.toLowerCase().trim())
  const b = fold((fix ?? '').toLowerCase().trim())
  if (!b || a === b) return 'built'
  if (a.length >= 5 && !KNOWN.has(a) && distance(a, b) <= 2) return 'built'
  return v
}
interface Judgement {
  n: number
  cells?: Array<{ i: number; v: Verdict; fix?: string }>
  grammar?: Array<{ id: string; v: Verdict; fix?: string }>
  other?: Array<{ form: string; lemma: string; v: Verdict; fix?: string }>
  claims?: Array<{ id: string; note?: string }>
  languages?: string[]
}
interface Row {
  seq: number
  concept: string
  key: string
  kind: string
  form: string | null
  fix: string | null
  day: string
  created_at: number
}

// A node as Haiku wrote it, made safe for the index: lists of single words
// under keys the course uses (a phrase only as the base form).
function clean(n: Node): Node {
  if (!n || typeof n !== 'object') return n
  const forms: Record<string, string[]> = {}
  for (const [k, v] of Object.entries(n.forms ?? {})) {
    if (k !== 'base' && !FORM_KEYS.has(k)) continue
    const list = (Array.isArray(v) ? v : [v]).filter((f): f is string => typeof f === 'string' && !!f.trim() && (k === 'base' || !f.trim().includes(' ')))
    if (list.length) forms[k] = list.map((f) => f.trim().toLowerCase())
  }
  return { ...n, id: String(n.id ?? '').toLowerCase(), forms, requires: Array.isArray(n.requires) ? n.requires : [] }
}

// Adds words Haiku hasn't seen in the graph. Returns the cost.
async function extend(db: D1Database, lang: string, g: Graph, key: string, words: string[]): Promise<number> {
  const want = [...new Set(words.filter((w): w is string => typeof w === 'string' && !!w.trim()).map((w) => w.toLowerCase()))].filter((w) => !g.index.exact.has(w) && !g.index.folded.has(fold(w)) && !g.byId.has(w)).slice(0, 40)
  if (!want.length) return 0
  const grammar = g.nodes.filter(isGrammar)
  const r = await complete(key, WORKHORSE, EXTEND(grammar), `Write nodes for: ${want.join(', ')}`, 6000)
  const out = (json<Node[]>(r.text) ?? []).map(clean)
  const now = Date.now()
  const ok = out.filter(
    (n) =>
      n &&
      typeof n.id === 'string' &&
      n.kind === 'word' &&
      !g.byId.has(n.id) &&
      n.forms &&
      n.forms.base?.length &&
      (n.requires ?? []).every((q) => g.byId.has(q))
  )
  if (ok.length)
    await db.batch(ok.map((n) => db.prepare('INSERT OR IGNORE INTO graph_nodes (lang, id, node, added_at) VALUES (?, ?, ?, ?)').bind(lang, n.id, JSON.stringify({ ...n, requires: n.requires ?? [] }), now)))
  return r.cost
}

// Reads the learner's messages since last time (up to `max` of them) and
// records the evidence. Returns the cost.
export async function judge(db: D1Database, sub: string, lang: string, key: string | null, max = 12): Promise<number> {
  if (!key) return 0
  const done = (await db.prepare('SELECT judged_seq FROM graph_progress WHERE user_sub = ? AND lang = ?').bind(sub, lang).first<number>('judged_seq')) ?? 0
  const msgs = (
    await db
      .prepare('SELECT seq, role, content, created_at, tz FROM messages WHERE user_sub = ? AND lang = ? AND seq >= ? ORDER BY seq LIMIT ?')
      .bind(sub, lang, Math.max(0, done), max * 2 + 1)
      .all<{ seq: number; role: string; content: string; created_at: number; tz: string | null }>()
  ).results
  let g = await graph(db, lang)
  let cost = 0
  // The tutor's [[...]] words: shown, no model needed. New ones join the graph.
  const said: string[] = []
  const rows: Row[] = []
  const turns: Array<{ seq: number; tutor: string; text: string; found: ReturnType<typeof find>; day: string; at: number }> = []
  let tutor = ''
  for (const m of msgs) {
    const text = m.content.replace(PASSAGE, ' ')
    if (m.role === 'assistant') {
      tutor = text
      if (m.seq <= done) continue
      // Capitalized words are names (Tom, Yara), not vocabulary.
      for (const [, s] of text.matchAll(/\[\[([^\[\]\n]{1,300})\]\]/g)) said.push(...(s.match(TOKEN) ?? []).filter((t) => t === t.toLowerCase()))
      continue
    }
    if (m.seq <= done) continue
    turns.push({ seq: m.seq, tutor: tutor.slice(-1500), text, found: [], day: localDay(m.created_at, m.tz), at: m.created_at })
  }
  const last = msgs.filter((m) => m.seq > done).at(-1)?.seq
  if (!last) return 0
  cost += await extend(db, lang, g, key, said).catch((e) => (console.error('extend', String(e)), 0))
  g = await graph(db, lang)
  for (const m of msgs) {
    if (m.role !== 'assistant' || m.seq <= done) continue
    const day = localDay(m.created_at, m.tz)
    for (const [, s] of m.content.replace(PASSAGE, ' ').matchAll(/\[\[([^\[\]\n]{1,300})\]\]/g))
      for (const f of find(g.index, s)) for (const c of f.cells) rows.push({ seq: m.seq, concept: c.concept, key: c.key, kind: 'shown', form: f.form, fix: null, day, created_at: m.created_at })
  }
  for (const t of turns) t.found = find(g.index, t.text)
  if (turns.length) {
    const grammar = g.nodes.filter(isGrammar)
    const user = turns
      .map((t, n) => {
        const list = t.found.flatMap((f) => f.cells.map((c) => ({ f, c })))
        return `## ${n + 1}\nTutor before: ${t.tutor || '(nothing)'}\nLearner: ${t.text}\nFound cells:\n${list.map(({ f, c }, i) => `${i}. "${f.form}"${f.noAccent ? ' (no accent)' : ''} = ${c.concept} × ${c.key}`).join('\n') || '(none)'}`
      })
      .join('\n\n')
    const r = await complete(key, WORKHORSE, JUDGE(grammar), user, 4000)
    cost += r.cost
    const out = json<Judgement[]>(r.text)
    if (!out) throw new Error('judge: no JSON')
    const lemmas: string[] = []
    for (const j of out) {
      const t = turns[j.n - 1]
      if (!t) continue
      const list = t.found.flatMap((f) => f.cells.map((c) => ({ f, c })))
      const add = (concept: string, key: string, v: Verdict, form: string | null, fix?: string) =>
        v !== 'skip' && ['built', 'echo', 'wrong'].includes(v) && rows.push({ seq: t.seq, concept, key, kind: v, form, fix: fix ?? null, day: t.day, created_at: t.at })
      for (const c of j.cells ?? []) {
        const hit = list[c.i]
        if (hit) add(hit.c.concept, hit.c.key, noop(c.v, hit.f.form, c.fix), hit.f.form, hit.f.noAccent && !c.fix ? 'accent' : c.fix)
      }
      for (const gr of j.grammar ?? []) if (g.byId.has(gr.id) && isGrammar(g.byId.get(gr.id)!)) add(gr.id, 'grammar', gr.v, null, gr.fix)
      for (const o of j.other ?? []) if (typeof o.lemma === 'string') lemmas.push(o.lemma)
      for (const c of j.claims ?? []) if (g.byId.has(c.id)) rows.push({ seq: t.seq, concept: c.id, key: 'claim', kind: 'claim', form: null, fix: c.note ?? null, day: t.day, created_at: t.at })
      for (const l of j.languages ?? []) if (/^[a-z]{2}(-[A-Z]{2})?$/.test(l)) rows.push({ seq: t.seq, concept: `lang:${l}`, key: 'claim', kind: 'claim', form: null, fix: null, day: t.day, created_at: t.at })
    }
    // Words the graph lacked: add them, then file the evidence on their cells.
    cost += await extend(db, lang, g, key, lemmas).catch((e) => (console.error('extend', String(e)), 0))
    g = await graph(db, lang)
    for (const j of out) {
      const t = turns[j.n - 1]
      if (!t) continue
      for (const o of j.other ?? []) {
        if (o.v === 'skip' || !o.lemma) continue
        // Already filed as a found cell: Haiku sometimes lists it twice.
        if (t.found.some((f) => f.form === o.form.toLowerCase())) continue
        const node = g.byId.get(o.lemma.toLowerCase()) ?? g.index.exact.get(o.lemma.toLowerCase())?.map((c) => g.byId.get(c.concept)).find(Boolean)
        if (!node) continue
        const cell = o.v !== 'wrong' && find(g.index, o.form).flatMap((f) => f.cells).find((c) => c.concept === node.id)
        rows.push({ seq: t.seq, concept: node.id, key: cell ? cell.key : node.words ? 'word' : 'base', kind: noop(o.v, o.form, o.fix), form: o.form, fix: o.fix ?? null, day: t.day, created_at: t.at })
      }
    }
  }
  const stmts = rows.map((r) =>
    db
      .prepare('INSERT INTO evidence (user_sub, lang, seq, concept, key, kind, form, fix, day, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(sub, lang, r.seq, r.concept, r.key, r.kind, r.form, r.fix, r.day, r.created_at)
  )
  stmts.push(
    db
      .prepare('INSERT INTO graph_progress (user_sub, lang, judged_seq) VALUES (?, ?, ?) ON CONFLICT (user_sub, lang) DO UPDATE SET judged_seq = excluded.judged_seq')
      .bind(sub, lang, last)
  )
  for (let i = 0; i < stmts.length; i += 90) await db.batch(stmts.slice(i, i + 90))
  return cost
}

// Levels, from the evidence:
// - claimed: they said they know it, and haven't shown it yet
// - seen: the tutor gave it to hear, they haven't written it
// - echoed: they've only said it back
// - built: they made it themselves
// - solid: built right on three separate days (the floor rule), lately
// - fading: was solid, unused for three weeks
// - shaky: wrong in one of their last three uses
export type Level = 'claimed' | 'seen' | 'echoed' | 'built' | 'solid' | 'fading' | 'shaky'
export interface Familiarity {
  concept: string
  key: string
  level: Level
  built: number
  echoed: number
  wrong: number
  shown: number
  days: number
  last: number
  fixes: string[]
}

const FADE = 21 * 86400_000

function level(ev: Row[], now: number): Omit<Familiarity, 'concept' | 'key'> {
  const uses = ev.filter((e) => e.kind !== 'shown' && e.kind !== 'claim').sort((a, b) => a.created_at - b.created_at)
  const built = uses.filter((e) => e.kind === 'built')
  const days = new Set(built.map((e) => e.day)).size
  const last = Math.max(0, ...ev.map((e) => e.created_at))
  const base = {
    built: built.length,
    echoed: uses.filter((e) => e.kind === 'echo').length,
    wrong: uses.filter((e) => e.kind === 'wrong').length,
    shown: ev.filter((e) => e.kind === 'shown').length,
    days,
    last,
    fixes: [...new Set(uses.filter((e) => e.kind === 'wrong' && e.form).map((e) => `${e.form}${e.fix ? ` → ${e.fix}` : ''}`))].slice(-3),
  }
  const l: Level = uses.slice(-3).some((e) => e.kind === 'wrong')
    ? 'shaky'
    : days >= 3
      ? now - Math.max(...built.map((e) => e.created_at)) > FADE
        ? 'fading'
        : 'solid'
      : built.length
        ? 'built'
        : uses.length
          ? 'echoed'
          : ev.some((e) => e.kind === 'claim')
            ? 'claimed'
            : 'seen'
  return { ...base, level: l }
}

const REACHED: Level[] = ['built', 'solid', 'fading', 'shaky']

export interface LearnerMap {
  cells: Familiarity[] // word × grammar
  concepts: Array<Familiarity & { name: string; kind: string; words: number }> // per concept: words and grammar
  reached: number
  total: number
  frontier: Array<{ id: string; name: string }>
  languages: string[] // other languages they say they know some of (pt-BR, es)
  recent: string[] // concepts with evidence in the last day
  added: number // words added to the graph at runtime
}

export async function map(db: D1Database, sub: string, lang: string, now = Date.now()): Promise<LearnerMap> {
  const g = await graph(db, lang)
  const ev = (
    await db.prepare('SELECT seq, concept, key, kind, form, fix, day, created_at FROM evidence WHERE user_sub = ? AND lang = ?').bind(sub, lang).all<Row>()
  ).results
  const group = (k: (e: Row) => string) => {
    const m = new Map<string, Row[]>()
    for (const e of ev) m.set(k(e), [...(m.get(k(e)) ?? []), e])
    return m
  }
  const cells = [...group((e) => `${e.concept}\t${e.key}`)].map(([k, rows]) => {
    const [concept, key] = k.split('\t')
    return { concept, key, ...level(rows, now) }
  })
  // A grammar concept's evidence: its own, and every word's form it makes.
  // A word's: all its cells.
  const per = new Map<string, Row[]>()
  for (const e of ev) {
    for (const id of e.key === 'grammar' || e.key === 'base' || e.key === 'word' ? [e.concept] : [e.concept, e.key]) per.set(id, [...(per.get(id) ?? []), e])
  }
  const concepts = [...per]
    .filter(([id]) => g.byId.has(id))
    .map(([id, rows]) => {
      const n = g.byId.get(id)!
      return { concept: id, key: '', name: n.name, kind: n.kind, words: new Set(rows.filter((r) => r.kind === 'built' && r.key === id).map((r) => r.concept)).size, ...level(rows, now) }
    })
  const reachedIds = new Set(concepts.filter((c) => REACHED.includes(c.level)).map((c) => c.concept))
  const goal = g.nodes.filter(tracked)
  const ready = (n: Node) => n.requires.every((r) => reachedIds.has(r) || !tracked(g.byId.get(r) ?? ({ kind: 'word' } as Node)))
  return {
    cells,
    concepts,
    reached: goal.filter((n) => reachedIds.has(n.id)).length,
    total: goal.length,
    frontier: goal.filter((n) => !reachedIds.has(n.id) && ready(n)).map((n) => ({ id: n.id, name: n.name })),
    languages: [...new Set(ev.filter((e) => e.concept.startsWith('lang:')).map((e) => e.concept.slice(5)))],
    recent: [...new Set(ev.filter((e) => now - e.created_at < 86400_000 && e.kind !== 'shown').flatMap((e) => [e.concept, e.key]))].filter((id) => g.byId.has(id)),
    added: g.nodes.length - BASE.length,
  }
}

// Near the end of the map: the tutor hears about it, and Eli gets one email
// per learner so he can extend the graph.
export const NEAR = 0.8

type Parallels = Record<string, { name: string; concepts: Record<string, { relation: string; note: string }> }>
const PARALLELS = Object.fromEntries(Object.entries(parallels).filter(([k]) => k !== 'note')) as unknown as Parallels

// What the tutor gets after the learner's message: a tracker's notes on
// where they are, short enough to read every turn. Empty until there's
// evidence.
export function mapBlock(m: LearnerMap): string {
  if (!m.concepts.length && !m.languages.length) return ''
  const name = (c: { name: string }) => c.name.replace(/\s*\(.*\)$/, '')
  const pick = (l: Level) => m.concepts.filter((c) => c.level === l).sort((a, b) => b.last - a.last).slice(0, 6)
  const lines: string[] = []
  const next = m.frontier.slice(0, 6)
  if (next.length) lines.push(`Next on the map (they have what each needs): ${next.map(name).join('; ')}.`)
  const shaky = pick('shaky')
  if (shaky.length) lines.push(`Shaky lately: ${shaky.map((c) => `${name(c)}${c.fixes.length ? ` (${c.fixes.join(', ')})` : ''}`).join('; ')}.`)
  const fading = pick('fading')
  if (fading.length) lines.push(`Solid once, not used for three weeks: ${fading.map(name).join('; ')}.`)
  const claimed = pick('claimed')
  if (claimed.length) lines.push(`They say they know, not shown yet: ${claimed.map(name).join('; ')}.`)
  for (const l of m.languages) {
    const p = PARALLELS[l]
    if (!p) continue
    const near = new Set([...next.map((c) => c.id), ...shaky.map((c) => c.concept), ...fading.map((c) => c.concept), ...m.recent])
    const notes = Object.entries(p.concepts)
      .filter(([id, n]) => near.has(id) && n.relation !== 'shared')
      .map(([, n]) => n.note)
      .slice(0, 5)
    lines.push(`They know some ${p.name}.${notes.length ? ` Where it differs on what's around now: ${notes.join(' ')}` : ''}`)
  }
  if (m.total && m.reached / m.total >= NEAR) {
    const left = m.frontier.length
    lines.push(
      `They've reached ${m.reached} of the ${m.total} grammar points on the map. ${left ? 'Teach what\'s left first. ' : ''}The map ends there for now and Eli is extending it: past it, use what they know in new combinations, in conversation and reading, and bring in new grammar when they reach for it.`
    )
  }
  return `<map>\n${lines.join('\n')}\n</map>`
}

export async function alertIfNear(db: D1Database, env: NotifyEnv, sub: string, lang: string, m: LearnerMap): Promise<void> {
  if (!m.total || m.reached / m.total < NEAR) return
  const claimed = await db
    .prepare('UPDATE graph_progress SET alerted_at = ? WHERE user_sub = ? AND lang = ? AND alerted_at IS NULL')
    .bind(Date.now(), sub, lang)
    .run()
  if (!claimed.meta.changes) return
  await notify(
    env,
    'Mundo',
    `Mundo: a learner is near the end of the ${lang} map`,
    `A learner has used ${m.reached} of ${m.total} grammar points on the map (${Math.round((100 * m.reached) / m.total)}%).\n\nStill to come:\n${m.frontier.map((f) => `- ${f.id}: ${f.name}`).join('\n') || '- nothing'}\n\nWords added at runtime so far: ${m.added}.\n\nTime to extend the graph (mundo/graph/overlay.json) past the beginning.`
  )
}
