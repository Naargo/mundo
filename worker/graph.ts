// Familiarity on the concept graph. The plan is the language's course graph
// (languages/<code>/concepts.ts, with Mundo's overlay for
// Portuguese, graph/overlay.json; worker/languages.ts) plus words Haiku adds
// as learners meet them (graph_nodes). After each reply the judge reads the learner's new
// messages: the form index finds the cells in them for free, and Haiku says
// for each whether they built it, echoed the tutor, or got it wrong, which
// grammar the message shows on its own, and what words the graph
// doesn't have yet. Levels are worked out from that evidence when read.
//
// Extending the graph past the beginning is Opus's job, done by hand into
// the overlay and reviewed: the runtime only adds words. When a learner
// reaches most of the map, the tutor is told and Eli gets an email.
//
// A subject that isn't a language (worker/subjects.ts) has no words or
// forms: its graph is concepts only, and its judge (SUBJECT_JUDGE) reads
// what the learner worked out: what they noticed, named, predicted, applied
// or explained, on purpose.
import { type Cell, type Node, formIndex } from './forms'
import type { Language } from './languages'
import type { Subject } from './subjects'
import { same, widgetReads } from '../src/lib/widgets'
import { DONE, NEXT } from './prompt'
import { type Course, courseOf, isLanguage } from './courses'
import { MODELS, WORKHORSE, complete } from './model'
import { type NotifyEnv, notify } from './notify'
import { REACH, SOLID, TARGET, memory } from './memory'

export type { Node }
const langOf = courseOf
// The form keys a word may use: the ones the course's own words use (plural-s,
// adj-gender, the verb tenses), not every grammar id.
const formKeys = (lang: Course) => new Set(lang.nodes.flatMap((n) => Object.keys(n.forms ?? {})))
const isGrammar = (n: Node) => n.kind === 'grammar' || n.kind === 'pattern' || n.kind === 'concept'
// Sounds, stress, letters and cognate patterns can't be seen in typed
// messages, so they don't count toward reaching the map.
const tracked = (lang: Course) => (n: Node) => isGrammar(n) && !(isLanguage(lang) && lang.untracked.test(n.id))

async function graph(db: D1Database, code: string) {
  const lang = langOf(code)
  const keys = formKeys(lang)
  const extra = (await db.prepare('SELECT node FROM graph_nodes WHERE lang = ?').bind(lang.code).all<{ node: string }>()).results.map((r) => clean(JSON.parse(r.node) as Node, keys))
  const nodes = [...lang.nodes, ...extra]
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const fold = isLanguage(lang) ? lang.fold : (s: string) => s
  const index = formIndex(nodes, fold)
  return { lang, fold, keys, nodes, byId, index, known: new Set(index.folded.keys()), added: extra.length }
}
type Graph = Awaited<ReturnType<typeof graph>>

const PASSAGE = /<passage[\s\S]*?<\/passage>/g
const TOKEN = /[\p{L}]+(?:-[\p{L}]+)*/gu
const bounded = (ph: string) => new RegExp(`(?<![\\p{L}])${ph.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'giu')

// The cells the index finds in a text: phrases first (se faz favor), then
// single words, with accents or without.
// A match without accents is a guess, not a match: "da" (of the) isn't "dá"
// (gives) with the accent left off. The judge decides which it is.
type Found = { form: string; cells: Cell[]; noAccent: boolean; spelled?: string }
function find(g: Graph, text: string): Found[] {
  const { index, fold } = g
  let low = text.toLowerCase()
  const out: Found[] = []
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
    else if (index.folded.get(fold(t))) out.push({ form: t, cells: index.folded.get(fold(t))!, noAccent: true, spelled: index.spelled.get(fold(t)) })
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

const JUDGE = (lang: Language, grammar: Node[]) => `You track what a learner of ${lang.name} can do, from their messages in a chat with their tutor. For each numbered message you get the tutor's message just before it, the learner's message, and the cells our index found in it. A cell is a word crossed with the grammar that makes the form: ${lang.judge.cells}. The standard is ${lang.standard}.

For each found cell (by its number i), say:
- "built": they produced it themselves, right for what they meant.
- "echo": they repeated it from the tutor's message just before (copying, or saying it back to practise).
- A line like {{blanks: Eu *falei* com ela.}} is sentences the tutor wrote with gaps they filled: only the words in stars are theirs, so judge those (built or wrong by the same rules), and the rest of the sentence is the tutor's, an echo at most.
- "wrong": this word itself is the wrong form or the wrong word for what they meant (${lang.judge.wrong}); put the right form of this word in "fix". If this word is right and the mistake is elsewhere in the message, this cell is "built" and the mistake goes on its own cell. A typo or a missing accent that leaves the word recognizable (${lang.judge.typos}) is not wrong: it's "built" (or "echo"), with the spelling in "fix". A cell found without its accent may also be a different word that's spelled without one${lang.judge.unaccented ? ` (${lang.judge.unaccented})` : ''}: then skip the cell and list the word under "other".
- "skip": it isn't this cell here. A form that fits two cells counts only for the one they meant: ${lang.judge.skip}. Also skip words they only quote to ask about ("what does this word mean?") and English words that happen to look like ${lang.name}.

Then list what else the message shows:
- "grammar": concepts from the list below that the message shows on its own terms, beyond the cells: ${lang.judge.grammar}. Same verdicts (built, echo, wrong with fix). Only what the message clearly shows.
- "other": ${lang.name} words they wrote that no found cell covers: the form as written, its dictionary form ("lemma"), and "built", "echo" or "wrong" with "fix", by the same rules. ${lang.judge.other} Leave out names, and English words written as English (a shopping list in English isn't an attempt at ${lang.name}, so "apples" is not a wrong word for apples).

- "claims": things they say they already know ("I learned the past tense at school", "I know the numbers"), as concept ids from the list below with their words in "note". Only what they say about themselves, not what they show.
- "languages": other languages they say they know some of, as codes: "pt-BR" for Brazilian Portuguese, "es" for Spanish, "ru" for Russian, "bg" for Bulgarian, and so on.

Grammar concepts:
${grammar.map((g) => `${g.id} | ${g.name}`).join('\n')}

Reply with JSON only, one entry per message: [{"n": 1, "cells": [{"i": 0, "v": "built"}], "grammar": [{"id": "pronoun-drop", "v": "built"}], "other": [{"form": "iogurt", "lemma": "iogurte", "v": "built", "fix": "iogurte"}], "claims": [{"id": "past-ar", "note": "learned the past tense at school"}], "languages": ["pt-BR"]}]. Leave out any list that would be empty.`

const EXTEND = (lang: Language, keys: Set<string>, grammar: Node[]) => `You extend a concept graph for a ${lang.name} course with word nodes. The standard is ${lang.standard}. Each node: {"id": the dictionary form, "kind": "word", "name": "word - English meaning", "pos": "noun" | "verb" | "adj" | "adv" | "other", "gender": for nouns, "requires": [], "frequency": 1-5, "complexity": 1-5, "topic": a word or two, "forms": {...}}. forms are keyed by the grammar concept that makes each form available, and every value is a list of single words: "base" is the dictionary form; every other key must be one of: ${[...keys].join(', ')}. ${lang.extend} When no key fits a form, leave the form out. A verb that takes a preposition requires the concept for it when there is one. Give one node per dictionary form, even if you were given several of its forms. Leave out names and anything that isn't a ${lang.name} word.${EXAMPLE(lang)}

Grammar ids:
${grammar.map((g) => `${g.id} | ${g.name}`).join('\n')}

Reply with a JSON array of nodes only.`

// One of the course's own word nodes, so the shape and the keys are clear.
const EXAMPLE = (lang: Language) => {
  const n = lang.nodes.filter((n) => n.kind === 'word' && Object.keys(n.forms ?? {}).length >= 3)[0]
  return n ? `\n\nA node from the course, for the shape:\n${JSON.stringify({ id: n.id, kind: n.kind, name: n.name, pos: n.pos, gender: (n as { gender?: string }).gender, forms: n.forms })}` : ''
}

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
// An accent that makes another word (dá for da, e for é) is a real mistake:
// the form they wrote is itself a word the graph knows.
function noop(g: Graph, v: Verdict, form: string, fix?: string): Verdict {
  if (v !== 'wrong') return v
  const raw = form.toLowerCase().trim()
  const a = g.fold(raw)
  const b = g.fold((fix ?? '').toLowerCase().trim())
  if (!b || raw === (fix ?? '').toLowerCase().trim()) return 'built'
  if (a === b) return g.index.exact.has(raw) ? v : 'built'
  if (a.length >= 5 && !g.known.has(a) && distance(a, b) <= 2) return 'built'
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
function clean(n: Node, keys: Set<string>): Node {
  if (!n || typeof n !== 'object') return n
  const forms: Record<string, string[]> = {}
  for (const [k, v] of Object.entries(n.forms ?? {})) {
    if (k !== 'base' && !keys.has(k)) continue
    const list = (Array.isArray(v) ? v : [v]).filter((f): f is string => typeof f === 'string' && !!f.trim() && (k === 'base' || !f.trim().includes(' ')))
    if (list.length) forms[k] = list.map((f) => f.trim().toLowerCase())
  }
  return { ...n, id: String(n.id ?? '').toLowerCase(), forms, requires: Array.isArray(n.requires) ? n.requires : [] }
}

// Adds words Haiku hasn't seen in the graph. Returns the cost.
async function extend(db: D1Database, g: Graph, key: string, words: string[]): Promise<number> {
  if (!isLanguage(g.lang)) return 0
  const want = [...new Set(words.filter((w): w is string => typeof w === 'string' && !!w.trim()).map((w) => w.toLowerCase()))].filter((w) => !g.index.exact.has(w) && !g.byId.has(w)).slice(0, 40)
  if (!want.length) return 0
  const grammar = g.nodes.filter(isGrammar)
  const r = await complete(key, WORKHORSE, EXTEND(g.lang as Language, g.keys, grammar), `Write nodes for: ${want.join(', ')}`, 6000)
  const out = (json<Node[]>(r.text) ?? []).map((n) => clean(n, g.keys))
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
    await db.batch(ok.map((n) => db.prepare('INSERT OR IGNORE INTO graph_nodes (lang, id, node, added_at) VALUES (?, ?, ?, ?)').bind(g.lang.code, n.id, JSON.stringify({ ...n, requires: n.requires ?? [] }), now)))
  return r.cost
}

// Reads the learner's messages since last time (up to `max` of them) and
// records the evidence. Returns the cost.
export async function judge(db: D1Database, sub: string, lang: string, key: string | null, max = 12): Promise<number> {
  if (!key) return 0
  const course = langOf(lang)
  if (!isLanguage(course)) return judgeSubject(db, sub, course, key, max)
  const done = (await db.prepare('SELECT judged_seq FROM graph_progress WHERE user_sub = ? AND lang = ?').bind(sub, lang).first<number>('judged_seq')) ?? -1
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
      // Capitalized words are names (Maria, João), not vocabulary.
      for (const [, s] of text.matchAll(/\[\[([^\[\]\n]{1,300})\]\]/g)) said.push(...(s.split('|')[0].match(TOKEN) ?? []).filter((t) => t === t.toLowerCase()))
      continue
    }
    if (m.seq <= done) continue
    turns.push({ seq: m.seq, tutor: tutor.slice(-1500), text, found: [], day: localDay(m.created_at, m.tz), at: m.created_at })
  }
  const last = msgs.filter((m) => m.seq > done).at(-1)?.seq
  if (!last) return 0
  cost += await extend(db, g, key, said).catch((e) => (console.error('extend', String(e)), 0))
  g = await graph(db, lang)
  for (const m of msgs) {
    if (m.role !== 'assistant' || m.seq <= done) continue
    const day = localDay(m.created_at, m.tz)
    for (const [, s] of m.content.replace(PASSAGE, ' ').matchAll(/\[\[([^\[\]\n]{1,300})\]\]/g))
      for (const f of find(g, s.split('|')[0])) for (const c of f.cells) rows.push({ seq: m.seq, concept: c.concept, key: c.key, kind: 'shown', form: f.form, fix: null, day, created_at: m.created_at })
  }
  for (const t of turns) t.found = find(g, t.text)
  if (turns.length) {
    const grammar = g.nodes.filter(isGrammar)
    const user = turns
      .map((t, n) => {
        const list = t.found.flatMap((f) => f.cells.map((c) => ({ f, c })))
        return `## ${n + 1}\nTutor before: ${t.tutor || '(nothing)'}\nLearner: ${t.text}\nFound cells:\n${list.map(({ f, c }, i) => `${i}. "${f.form}"${f.noAccent ? ` (found without its accent: the graph has "${f.spelled ?? '?'}", which may be another word)` : ''} = ${c.concept} × ${c.key}`).join('\n') || '(none)'}`
      })
      .join('\n\n')
    const r = await complete(key, WORKHORSE, JUDGE(g.lang as Language, grammar), user, 4000)
    cost += r.cost
    const out = json<Judgement[]>(r.text)
    if (!out) throw new Error('judge: no JSON')
    const lemmas: string[] = []
    const filed = new Set<string>() // seq and form of every cell with a verdict
    for (const j of out) {
      const t = turns[j.n - 1]
      if (!t) continue
      const list = t.found.flatMap((f) => f.cells.map((c) => ({ f, c })))
      const add = (concept: string, key: string, v: Verdict, form: string | null, fix?: string) =>
        v !== 'skip' && ['built', 'echo', 'wrong'].includes(v) && rows.push({ seq: t.seq, concept, key, kind: v, form, fix: fix ?? null, day: t.day, created_at: t.at })
      for (const c of j.cells ?? []) {
        const hit = list[c.i]
        if (hit && c.v !== 'skip') filed.add(`${t.seq}\t${hit.f.form}`)
        if (hit) add(hit.c.concept, hit.c.key, noop(g, c.v, hit.f.form, c.fix), hit.f.form, hit.f.noAccent && !c.fix ? hit.f.spelled : c.fix)
      }
      for (const gr of j.grammar ?? []) if (g.byId.has(gr.id) && isGrammar(g.byId.get(gr.id)!)) add(gr.id, 'grammar', gr.v, null, gr.fix)
      for (const o of j.other ?? []) if (typeof o.lemma === 'string') lemmas.push(o.lemma)
      for (const c of j.claims ?? []) if (g.byId.has(c.id)) rows.push({ seq: t.seq, concept: c.id, key: 'claim', kind: 'claim', form: null, fix: c.note ?? null, day: t.day, created_at: t.at })
      for (const l of j.languages ?? []) if (/^[a-z]{2}(-[A-Z]{2})?$/.test(l)) rows.push({ seq: t.seq, concept: `lang:${l}`, key: 'claim', kind: 'claim', form: null, fix: null, day: t.day, created_at: t.at })
    }
    // Words the graph lacked: add them, then file the evidence on their cells.
    cost += await extend(db, g, key, lemmas).catch((e) => (console.error('extend', String(e)), 0))
    g = await graph(db, lang)
    for (const j of out) {
      const t = turns[j.n - 1]
      if (!t) continue
      for (const o of j.other ?? []) {
        if (o.v === 'skip' || !o.lemma) continue
        // Already filed as a found cell: Haiku sometimes lists it twice.
        if (filed.has(`${t.seq}\t${o.form.toLowerCase()}`)) continue
        const node = g.byId.get(o.lemma.toLowerCase()) ?? g.index.exact.get(o.lemma.toLowerCase())?.map((c) => g.byId.get(c.concept)).find(Boolean)
        if (!node) continue
        const cell = o.v !== 'wrong' && find(g, o.form).flatMap((f) => f.cells).find((c) => c.concept === node.id)
        rows.push({ seq: t.seq, concept: node.id, key: cell ? cell.key : node.words ? 'word' : 'base', kind: noop(g, o.v, o.form, o.fix), form: o.form, fix: o.fix ?? null, day: t.day, created_at: t.at })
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

// The judge for a subject. There are no forms to find: Haiku reads each of
// the learner's messages against the concept list and says which ideas it
// shows them using on purpose, and how. Every sentence they write uses
// grammar, so only what they do when the question is about it counts.
const SUBJECT_JUDGE = (s: Subject, concepts: Node[]) => `You track what a learner understands of ${s.about}, from their messages in a chat with their tutor. The tutor teaches by asking them to work things out: to notice a pattern, name it, predict a case, apply a rule to something new, or explain why. For each numbered message you get the tutor's message just before it and the learner's reply.

The tutor uses these verdicts to decide what to teach next, so a wrong "built" is worse than a missing row: it tells the tutor they have something they don't. When in doubt, leave it out.

For each reply, list the concepts from the list below that it shows them using, each with a verdict:
- "built": they did it themselves and got it right, without the answer being handed to them: named it, applied it to a case they hadn't been shown, predicted right, or explained it. For example: ${s.judge.built}.
- "echo": they got there only because the tutor gave it away: said back what the tutor had just told them, answered a question that contained the answer, or got it right after hints that left one choice. For example: ${s.judge.echo}.
- "wrong": they tried and got it wrong: misnamed it, misapplied it, or predicted wrong. For example: ${s.judge.wrong}. Put the right answer in "fix", in a few words. A wrong guess the tutor asked for (predict before you're told) is still "wrong" here: that's how they learn, and the tracker needs to know.
For each, "form" is a short quote of what they wrote that shows it, under 60 characters.
${widgetReads(s.widgets)} Picking or bracketing every right word counts as built; a missed word or an extra one is wrong.
${s.judge.incidental} A reply like "ok", "yes" or "I don't know" shows nothing, and so does a vague feeling ("it sounds kind of the same"). The concept has to be the one the reply is about. Noticing something before the tutor has named it counts, if they noticed it themselves; a concept the tutor only mentioned or is leading toward doesn't count until they do something with it. List only the concept the reply shows most directly: finding the subject of a sentence is finding the subject, not every concept the sentence happens to contain.

Also list "claims": things they say they already know ("we did nouns at school", "I know what a syllable is"), as concept ids with their words in "note". Only what they say about themselves, not what they show.

Concepts:
${concepts.map((c) => `${c.id} | ${c.name}`).join('\n')}

Reply with JSON only, one entry per message: [{"n": 1, "concepts": [{"id": "${concepts[0]?.id ?? 'x'}", "v": "built", "form": "...", "fix": "only for wrong"}], "claims": [{"id": "...", "note": "..."}]}]. Leave out any list that would be empty.`

// A message the learner didn't write: a {{choose}} option they tapped, or
// one of the app's own (Let's start, Done for today, the next session, a
// topic). It shows nothing, and the judge once filed a tap on "One more" as
// evidence, quoting the tutor's buttons as the learner's words.
const APP = ["Hi! Let's start.", DONE, NEXT]
function said(text: string, tutor: string) {
  const options = [...tutor.matchAll(/\{\{\s*choose:\s*([^}]*)\}\}/g)].flatMap((m) => m[1].split('|').map((o) => o.trim()))
  return [...options, ...APP].some((o) => same(o, text)) || /^Let's switch topic: /.test(text)
}

async function judgeSubject(db: D1Database, sub: string, s: Subject, key: string, max: number): Promise<number> {
  const done = (await db.prepare('SELECT judged_seq FROM graph_progress WHERE user_sub = ? AND lang = ?').bind(sub, s.code).first<number>('judged_seq')) ?? -1
  const msgs = (
    await db
      .prepare('SELECT seq, role, content, created_at, tz FROM messages WHERE user_sub = ? AND lang = ? AND seq >= ? ORDER BY seq LIMIT ?')
      .bind(sub, s.code, Math.max(0, done), max * 2 + 1)
      .all<{ seq: number; role: string; content: string; created_at: number; tz: string | null }>()
  ).results
  const last = msgs.filter((m) => m.seq > done).at(-1)?.seq
  if (last == null) return 0
  const turns: Array<{ seq: number; tutor: string; text: string; day: string; at: number }> = []
  let tutor = ''
  for (const m of msgs) {
    if (m.role === 'assistant') tutor = m.content
    else if (m.seq > done && !said(m.content, tutor)) turns.push({ seq: m.seq, tutor: tutor.slice(-1500), text: m.content, day: localDay(m.created_at, m.tz), at: m.created_at })
  }
  const rows: Row[] = []
  let cost = 0
  if (turns.length) {
    const concepts = s.nodes.filter(isGrammar)
    const ids = new Set(concepts.map((c) => c.id))
    const user = turns.map((t, n) => `## ${n + 1}\nTutor before: ${t.tutor || '(nothing)'}\nLearner: ${t.text}`).join('\n\n')
    // Sonnet, not Haiku: in the first math lesson Haiku filed a right 8 × 50
    // as wrong and put a third of its rows under the wrong concept.
    const r = await complete(key, MODELS.sonnet.id, SUBJECT_JUDGE(s, concepts), user, 4000)
    cost += r.cost
    const out = json<Array<{ n: number; concepts?: Array<{ id: string; v: Verdict; form?: string; fix?: string }>; claims?: Array<{ id: string; note?: string }> }>>(r.text)
    if (!out) throw new Error('judge: no JSON')
    for (const j of out) {
      const t = turns[j.n - 1]
      if (!t) continue
      for (const c of j.concepts ?? [])
        if (ids.has(c.id) && ['built', 'echo', 'wrong'].includes(c.v))
          rows.push({ seq: t.seq, concept: c.id, key: 'concept', kind: c.v, form: c.form?.slice(0, 120) ?? null, fix: c.v === 'wrong' ? (c.fix?.slice(0, 200) ?? null) : null, day: t.day, created_at: t.at })
      for (const c of j.claims ?? []) if (ids.has(c.id)) rows.push({ seq: t.seq, concept: c.id, key: 'claim', kind: 'claim', form: null, fix: c.note ?? null, day: t.day, created_at: t.at })
    }
  }
  const stmts = rows.map((r) =>
    db
      .prepare('INSERT INTO evidence (user_sub, lang, seq, concept, key, kind, form, fix, day, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(sub, s.code, r.seq, r.concept, r.key, r.kind, r.form, r.fix, r.day, r.created_at)
  )
  stmts.push(
    db
      .prepare('INSERT INTO graph_progress (user_sub, lang, judged_seq) VALUES (?, ?, ?) ON CONFLICT (user_sub, lang) DO UPDATE SET judged_seq = excluded.judged_seq')
      .bind(sub, s.code, last)
  )
  for (let i = 0; i < stmts.length; i += 90) await db.batch(stmts.slice(i, i + 90))
  return cost
}

// Levels, from the evidence, with how well they hold each idea
// (worker/memory.ts: its stability in days, and the chance they'd recall it
// now):
// - claimed: they said they know it, and haven't shown it yet
// - seen: the tutor gave it to hear, they haven't written it
// - echoed: they've only said it back
// - built: they made it themselves
// - solid: it holds for three weeks or more
// - fading: it held for a week or more, and they've probably lost it by now
// - shaky: wrong in one of their last three uses
// An idea counts as reached, and opens the ideas that need it, once its
// stability reaches REACH: in practice, built on two separate days. It's due
// for practice when the chance they'd recall it drops below TARGET.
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
  stability: number
  recall: number
}

function level(ev: Row[], now: number): Omit<Familiarity, 'concept' | 'key'> {
  const uses = ev.filter((e) => e.kind !== 'shown' && e.kind !== 'claim').sort((a, b) => a.created_at - b.created_at)
  const built = uses.filter((e) => e.kind === 'built')
  const last = Math.max(0, ...ev.map((e) => e.created_at))
  const mem = memory(uses.map((e) => ({ kind: e.kind, at: e.created_at })), now)
  const base = {
    built: built.length,
    echoed: uses.filter((e) => e.kind === 'echo').length,
    wrong: uses.filter((e) => e.kind === 'wrong').length,
    shown: ev.filter((e) => e.kind === 'shown').length,
    days: new Set(built.map((e) => e.day)).size,
    last,
    fixes: [...new Set(uses.filter((e) => e.kind === 'wrong' && e.form).map((e) => `${e.form}${e.fix ? ` → ${e.fix}` : ''}`))].slice(-3),
    ...mem,
  }
  const l: Level = uses.slice(-3).some((e) => e.kind === 'wrong')
    ? 'shaky'
    : mem.stability >= 7 && mem.recall < 0.5
      ? 'fading'
      : mem.stability >= SOLID
        ? 'solid'
        : built.length
          ? 'built'
          : uses.length
            ? 'echoed'
            : ev.some((e) => e.kind === 'claim')
              ? 'claimed'
              : 'seen'
  return { ...base, level: l }
}

// Reached: it holds long enough to build on. Due: they've used it, it
// isn't shaky (that has its own line), and they're starting to lose it.
const reached = (f: Familiarity) => f.stability >= REACH
const due = (f: Familiarity) => f.stability > 0 && f.level !== 'shaky' && f.recall < TARGET



export interface LearnerMap {
  cells: Familiarity[] // word × grammar
  concepts: Array<Familiarity & { name: string; kind: string; words: number }> // per concept: words and grammar
  reached: number
  total: number
  frontier: Array<{ id: string; name: string }>
  languages: string[] // other languages they say they know some of (pt-BR, es)
  recent: string[] // concepts with evidence in the last day
  accents: string[] // accents they left off lately: "terrivel → terrível"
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
    for (const id of e.key === 'grammar' || e.key === 'concept' || e.key === 'base' || e.key === 'word' ? [e.concept] : [e.concept, e.key]) per.set(id, [...(per.get(id) ?? []), e])
  }
  const concepts = [...per]
    .filter(([id]) => g.byId.has(id))
    .map(([id, rows]) => {
      const n = g.byId.get(id)!
      return { concept: id, key: '', name: n.name, kind: n.kind, words: new Set(rows.filter((r) => r.kind === 'built' && r.key === id).map((r) => r.concept)).size, ...level(rows, now) }
    })
  const reachedIds = new Set(concepts.filter(reached).map((c) => c.concept))
  const isTracked = tracked(g.lang)
  const goal = g.nodes.filter(isTracked)
  const ready = (n: Node) => n.requires.every((r) => reachedIds.has(r) || !isTracked(g.byId.get(r) ?? ({ kind: 'word', id: r } as Node)))
  return {
    cells,
    concepts,
    reached: goal.filter((n) => reachedIds.has(n.id)).length,
    total: goal.length,
    frontier: goal.filter((n) => !reachedIds.has(n.id) && ready(n)).map((n) => ({ id: n.id, name: n.name })),
    languages: [...new Set(ev.filter((e) => e.concept.startsWith('lang:')).map((e) => e.concept.slice(5)))],
    accents: [
      ...new Set(
        ev
          .filter((e) => isLanguage(g.lang) && now - e.created_at < 14 * 86400_000 && e.form && e.fix && e.kind !== 'wrong' && e.form !== e.fix.toLowerCase() && g.fold(e.form) === g.fold(e.fix.toLowerCase()))
          .sort((a, b) => b.created_at - a.created_at)
          .map((e) => `${e.form} → ${e.fix}`)
      ),
    ].slice(0, 5),
    recent: [...new Set(ev.filter((e) => now - e.created_at < 86400_000 && e.kind !== 'shown').flatMap((e) => [e.concept, e.key]))].filter((id) => g.byId.has(id)),
    added: g.added,
  }
}

// Near the end of the map: the tutor hears about it, and Eli gets one email
// per learner so he can extend the graph.
export const NEAR = 0.8

// What the tutor gets after the learner's message: a tracker's notes on
// where they are, short enough to read every turn. Empty until there's
// evidence.
export function mapBlock(m: LearnerMap, code: string): string {
  if (!m.concepts.length && !m.languages.length) return ''
  const name = (c: { name: string }) => c.name.replace(/\s*\(.*\)$/, '')
  const pick = (l: Level) => m.concepts.filter((c) => c.level === l).sort((a, b) => b.last - a.last).slice(0, 6)
  const lines: string[] = []
  const next = m.frontier.slice(0, 6)
  if (next.length) lines.push(`Next on the map (they have what each needs): ${next.map(name).join('; ')}.`)
  const shaky = pick('shaky')
  if (shaky.length) lines.push(`Shaky lately: ${shaky.map((c) => `${name(c)}${c.fixes.length ? ` (${c.fixes.join(', ')})` : ''}`).join('; ')}.`)
  const fading = pick('fading')
  if (fading.length) lines.push(`Held once, probably lost by now: ${fading.map(name).join('; ')}.`)
  // Due: they're starting to lose it. Least held first, so a gap of a few
  // days brings the newest ideas to the front.
  const dueNow = m.concepts.filter((c) => due(c) && c.level !== 'fading').sort((a, b) => a.recall - b.recall).slice(0, 6)
  if (dueNow.length) lines.push(`Due, starting to slip: ${dueNow.map(name).join('; ')}.`)
  const fresh = m.concepts.filter((c) => c.stability > 0 && !reached(c)).length
  if (fresh >= 4) lines.push(`${fresh} ideas built only once, not settled yet: hold back the next one until some of these have come back on another day.`)
  if (m.accents.length) lines.push(`Accents they got wrong lately: ${m.accents.join(', ')}.`)
  const claimed = pick('claimed')
  if (claimed.length) lines.push(`They say they know, not shown yet: ${claimed.map(name).join('; ')}.`)
  const course = langOf(code)
  for (const l of isLanguage(course) ? m.languages : []) {
    const p = (course as Language).parallels[l]
    if (!p) continue
    const near = new Set([...next.map((c) => c.id), ...shaky.map((c) => c.concept), ...fading.map((c) => c.concept), ...dueNow.map((c) => c.concept), ...m.recent])
    const notes = Object.entries(p.concepts)
      .filter(([id]) => near.has(id))
      .map(([, n]) => `(${n.relation}) ${n.note}`)
      .slice(0, 5)
    lines.push(`They know some ${p.name}; how well, the conversation will tell.${notes.length ? ` Notes on what's around now: ${notes.join(' ')}` : ''}`)
  }
  if (m.total && m.reached / m.total >= NEAR) {
    const left = m.frontier.length
    lines.push(
      isLanguage(course)
        ? `They've reached ${m.reached} of the ${m.total} grammar points on the map. ${left ? 'Teach what\'s left first. ' : ''}The map ends there for now and Eli is extending it: past it, use what they know in new combinations, in conversation and reading, and bring in new grammar when they reach for it.`
        : `They've reached ${m.reached} of the ${m.total} ideas on the map. ${left ? 'Teach what\'s left first. ' : ''}The map ends there for now and Eli is extending it: past it, have them use what they know on harder material of their own, and bring in new ideas when they reach for them.`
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
    `Mundo: a learner is near the end of the ${langOf(lang).name} map`,
    `A learner has used ${m.reached} of ${m.total} ${isLanguage(langOf(lang)) ? 'grammar points' : 'ideas'} on the map (${Math.round((100 * m.reached) / m.total)}%).\n\nStill to come:\n${m.frontier.map((f) => `- ${f.id}: ${f.name}`).join('\n') || '- nothing'}${isLanguage(langOf(lang)) ? `\n\nWords added at runtime so far: ${m.added}.\n\nTime to extend the graph past the beginning (mundo/graph/, worker/languages.ts).` : `\n\nTime to extend the map (mundo/subjects/${lang}/graph.json).`}`
  )
}
