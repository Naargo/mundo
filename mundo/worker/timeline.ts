// One long conversation per learner and language, compressed by distance the
// way Slow Reader's companion timeline is (worker/timeline.ts there): recent
// messages stay whole; once there are too many characters of them, the
// oldest stretch is summarized, and five summaries of a tier roll up into one
// a tier higher. The prompt only grows at its end, so the cache holds until a
// new summary forms. A new summary moves the start of the whole messages, so
// they're all written to the cache again: we compress between sessions
// (compressIdle), once the cache has expired anyway.
import { WORKHORSE, complete } from './model'
import { type Course, courseOf } from './courses'

export interface Message {
  seq: number
  role: 'user' | 'assistant'
  content: string
  created_at: number
  tz: string | null
}
interface Summary {
  tier: number
  first_seq: number
  last_seq: number
  text: string
  start_at: number
  end_at: number
}

// A long raw tail (about a week of sessions): the learner's tangents and
// questions stay word for word, and cached turns cost little.
const SUMMARIZE_AT = 100_000 // chars of unsummarized messages before the oldest stretch is summarized
const SUMMARIZE_NOW = 160_000 // the same in the middle of a session, for one that never pauses
const CACHE_MS = 60 * 60 * 1000 // how long the cache lasts after the last request (the ttl in build)
const STRETCH = 15_000 // chars of messages in one tier-0 summary
const FAN_IN = 5 // summaries combined into one a tier up

export async function messages(db: D1Database, sub: string, lang: string, after = -1): Promise<Message[]> {
  return (await db.prepare('SELECT seq, role, content, created_at, tz FROM messages WHERE user_sub = ? AND lang = ? AND seq > ? ORDER BY seq').bind(sub, lang, after).all<Message>()).results
}

async function summaries(db: D1Database, sub: string, lang: string): Promise<Summary[]> {
  return (await db.prepare('SELECT tier, first_seq, last_seq, text, start_at, end_at FROM summaries WHERE user_sub = ? AND lang = ? ORDER BY first_seq, tier').bind(sub, lang).all<Summary>()).results
}

// seq comes from the table at write time, so two devices can't collide.
export function insert(db: D1Database, sub: string, lang: string, role: 'user' | 'assistant', content: string, at: number, tz: string) {
  return db
    .prepare(
      `INSERT INTO messages (user_sub, lang, seq, role, content, created_at, tz)
       VALUES (?1, ?2, (SELECT COALESCE(MAX(seq), -1) + 1 FROM messages WHERE user_sub = ?1 AND lang = ?2), ?3, ?4, ?5, ?6)`
    )
    .bind(sub, lang, role, content, at, tz)
}

// ------------------------------------------------------------------ time

export const validZone = (tz: string | null | undefined): string => {
  if (!tz) return 'UTC'
  try {
    new Intl.DateTimeFormat('en-GB', { timeZone: tz })
    return tz
  } catch {
    return 'UTC'
  }
}
const when = (ms: number, tz: string | null) => {
  const z = validZone(tz)
  return new Date(ms).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: z })
}
// A pause this long ends a session (also the app's separators, Chat.svelte).
export const GAP_MS = 30 * 60 * 1000
function gapLabel(ms: number): string {
  const min = Math.round(ms / 60000)
  if (min < 60) return `${min} min later`
  const h = Math.floor(min / 60)
  if (h < 48) return `${h} h later`
  return `${Math.round(h / 24)} days later`
}

// ---------------------------------------------------------------- prompt

// Which summaries stand for the conversation up to `upTo` (a seq): the
// coarsest covering each point, then the newest finer summary of each tier
// below the last one, so detail rises toward the present.
function cover(sums: Summary[], upTo: number): Summary[] {
  const out: Summary[] = []
  let at = 0
  while (at <= upTo) {
    let pick: Summary | null = null
    for (const s of sums) if (s.first_seq <= at && s.last_seq >= at && (!pick || s.tier > pick.tier)) pick = s
    if (!pick) {
      const next = sums.filter((s) => s.first_seq > at).reduce((m, s) => Math.min(m, s.first_seq), Infinity)
      if (next === Infinity) break
      at = next
      continue
    }
    out.push(pick)
    at = pick.last_seq + 1
  }
  const last = out[out.length - 1]
  if (last && last.tier > 0) {
    for (let t = last.tier - 1; t >= 0; t--) {
      const finer = sums.filter((s) => s.tier === t && s.last_seq <= upTo && !out.includes(s))
      if (finer.length) out.push(finer[finer.length - 1])
    }
    out.sort((a, b) => a.first_seq - b.first_seq || b.tier - a.tier)
  }
  return out
}

// How long this session has run, from the first message after the last
// long pause: the tutor's cue to suggest a break.
function sessionLine(msgs: Message[]) {
  if (!msgs.length) return ''
  let start = msgs.length - 1
  while (start > 0 && msgs[start].created_at - msgs[start - 1].created_at <= GAP_MS) start--
  const min = Math.round((msgs[msgs.length - 1].created_at - msgs[start].created_at) / 60000)
  const theirs = msgs.slice(start).filter((m) => m.role === 'user').length
  return `<session minutes="${min}" their_messages="${theirs}"/>\n`
}

type Block = { type: 'text'; text: string; cache_control?: { type: 'ephemeral'; ttl: '1h' } }
type Turn = { role: string; content: string | Block[] }

// The request's messages: the system prompt, the summarized past, then every
// message since, whole. Cache marks on the system prompt, the newest summary,
// and the turn before last (Anthropic models only). Each summary is a block of
// its own, so the older ones still come from the cache when one is added.
export async function build(db: D1Database, sub: string, lang: string, system: string, modelId: string, reminder: string): Promise<Turn[]> {
  const [msgs, sums] = await Promise.all([messages(db, sub, lang), summaries(db, sub, lang)])
  const boundary = sums.filter((s) => s.tier === 0).reduce((m, s) => Math.max(m, s.last_seq), -1)
  const turns: Array<{ role: string; content: string }> = []
  const past = cover(sums, boundary)
  if (past.length) {
    turns.push({ role: 'user', content: '' }) // the blocks go in below
    turns.push({ role: 'assistant', content: 'I have our earlier sessions in mind.' })
  }
  let prevAt = past.length ? Math.max(...past.map((s) => s.end_at)) : null
  for (const m of msgs) {
    if (m.seq <= boundary) continue
    let content = m.content
    if (m.role === 'user') {
      content = `<message time="${when(m.created_at, m.tz)}">\n${m.content}\n</message>`
      if (prevAt != null && m.created_at - prevAt > GAP_MS) content = `(${gapLabel(m.created_at - prevAt)})\n${content}`
    }
    const last = turns[turns.length - 1]
    if (last && last.role === m.role) last.content = `${last.content}\n\n${content}`
    else turns.push({ role: m.role, content })
    prevAt = m.created_at
  }
  const last = turns[turns.length - 1]
  if (last?.role === 'user' && reminder) last.content = `${last.content}\n\n${sessionLine(msgs)}${reminder}`
  const all: Array<{ role: string; content: string }> = [{ role: 'system', content: system }, ...turns]
  const cached = modelId.startsWith('anthropic/')
  const block = (text: string, mark: boolean): Block => ({ type: 'text', text, ...(mark && cached ? { cache_control: { type: 'ephemeral', ttl: '1h' } } : {}) })
  const marks = new Set([0, all.length - 2].filter((i) => i < all.length - 1))
  return all.map((m, i) => {
    if (past.length && i === 1) {
      const blocks = past.map((s, n) => block(`${n ? '' : '<past>\n'}<summary from="${when(s.start_at, null)}" to="${when(s.end_at, null)}">\n${s.text}\n</summary>\n`, n === past.length - 1))
      return { role: m.role, content: [...blocks, block('</past>', false)] }
    }
    return cached && marks.has(i) ? { role: m.role, content: [block(m.content, true)] } : m
  })
}

// ----------------------------------------------------------- compression

// The story of the conversation, as Slow Reader keeps it, not a ledger of
// what was learned: the learner's tangents and questions are how they learn,
// and the tutor builds on them ("remember when you asked why..."). What they
// know for sure belongs in a record edited in place (memory, later), since
// every roll-up would wear it down.
// What to keep word for word: the language, or the cases they worked on.
const VERBATIM = (c: Course) => (c.kind === 'language' ? `every ${c.name} word and phrase` : 'the words and sentences they worked on')
const SUMMARY_SYSTEM = (lang: Course, learner: string) =>
  `You keep the memory of a ${lang.name} tutor's sessions with ${learner}. Summarize the stretch of conversation you're given, in the tutor's own voice ("I showed them...", "they asked why..."), in order, keeping strictly to what's in it. Tell it as the conversation it was: what we worked on, the questions they asked and where those tangents led, what they noticed or connected on their own, the guesses they made and how we worked out the right answer, and what they said about their life. Keep ${VERBATIM(lang)} exactly as written, and their own words where they carry the point. Never invent what anyone said, asked or felt. Plain prose, no headers, as long as it needs to be.`
const ROLLUP_SYSTEM = (lang: Course, learner: string) =>
  `You keep the memory of a ${lang.name} tutor's sessions with ${learner}. Combine these consecutive summaries into one coarser summary in the tutor's voice, oldest first, keeping strictly to what they say. Keep the story: what we worked on, their questions and tangents and where they led, the turning points, their own words where they carry the point, and ${VERBATIM(lang)} exactly as written. Plain prose, no headers.`

// Summarize the oldest stretch while there's too much whole conversation,
// then roll five summaries into one a tier up while a tier has five spare.
// Returns what it cost. After a reply it runs with the higher limit, so it
// leaves an ordinary session alone; compressIdle does the usual work.
export async function compress(db: D1Database, sub: string, lang: Course, key: string, learner: string, limit = SUMMARIZE_NOW): Promise<number> {
  const [msgs, sums] = await Promise.all([messages(db, sub, lang.code), summaries(db, sub, lang.code)])
  let cost = 0
  let boundary = sums.filter((s) => s.tier === 0).reduce((m, s) => Math.max(m, s.last_seq), -1)
  const add: Array<Summary & { created_at: number }> = []
  for (let guard = 0; guard < 6; guard++) {
    const open = msgs.filter((m) => m.seq > boundary)
    const size = open.reduce((n, m) => n + m.content.length, 0)
    if (size <= (add.length ? SUMMARIZE_AT : limit)) break
    const stretch: Message[] = []
    let chars = 0
    for (const m of open) {
      stretch.push(m)
      chars += m.content.length
      // End a stretch on a tutor message, so a question and its answer stay together.
      if (chars >= STRETCH && m.role === 'assistant') break
    }
    const body = stretch.map((m) => `[${when(m.created_at, m.tz)}] ${m.role === 'user' ? learner : 'Tutor'}: ${m.content}`).join('\n\n')
    const r = await complete(key, WORKHORSE, SUMMARY_SYSTEM(lang, learner), body, 2000)
    cost += r.cost
    if (!r.text) break
    add.push({ tier: 0, first_seq: stretch[0].seq, last_seq: stretch[stretch.length - 1].seq, text: r.text, start_at: stretch[0].created_at, end_at: stretch[stretch.length - 1].created_at, created_at: Date.now() })
    boundary = stretch[stretch.length - 1].seq
  }
  const all = [...sums, ...add]
  for (let tier = 0; tier < 6; tier++) {
    const above = all.filter((s) => s.tier === tier + 1).reduce((m, s) => Math.max(m, s.last_seq), -1)
    const spare = all.filter((s) => s.tier === tier && s.first_seq > above).sort((a, b) => a.first_seq - b.first_seq)
    for (let i = 0; i + FAN_IN <= spare.length; i += FAN_IN) {
      const group = spare.slice(i, i + FAN_IN)
      const r = await complete(key, WORKHORSE, ROLLUP_SYSTEM(lang, learner), group.map((s) => `[${when(s.start_at, null)} to ${when(s.end_at, null)}] ${s.text}`).join('\n\n'), 2500)
      cost += r.cost
      if (!r.text) break
      const s = { tier: tier + 1, first_seq: group[0].first_seq, last_seq: group[group.length - 1].last_seq, text: r.text, start_at: group[0].start_at, end_at: group[group.length - 1].end_at, created_at: Date.now() }
      add.push(s)
      all.push(s)
    }
  }
  if (add.length) {
    await db.batch(
      add.map((s) =>
        db
          .prepare('INSERT OR REPLACE INTO summaries (user_sub, lang, tier, first_seq, last_seq, text, start_at, end_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(sub, lang.code, s.tier, s.first_seq, s.last_seq, s.text, s.start_at, s.end_at, s.created_at)
      )
    )
  }
  return cost
}

// Every 15 minutes (wrangler.jsonc crons): conversations that went quiet long
// enough ago for their cache to have expired, so compressing them costs no
// extra rewrite. The window gives a failed run a few more tries; after that
// it waits for the next session. The sign-in isn't here, so neither is the
// learner's name.
export async function compressIdle(db: D1Database, now = Date.now()): Promise<void> {
  const rows = (
    await db
      .prepare(
        `SELECT p.user_sub, p.lang, u.openrouter_key, (SELECT m.created_at FROM messages m WHERE m.user_sub = p.user_sub AND m.lang = p.lang ORDER BY m.seq DESC LIMIT 1) AS last
         FROM graph_progress p JOIN users u ON u.sub = p.user_sub WHERE u.openrouter_key IS NOT NULL`
      )
      .all<{ user_sub: string; lang: string; openrouter_key: string; last: number | null }>()
  ).results
  for (const r of rows) {
    const quiet = now - (r.last ?? 0)
    if (quiet < CACHE_MS || quiet > CACHE_MS * 3) continue
    const cost = await compress(db, r.user_sub, courseOf(r.lang), r.openrouter_key, 'the learner', SUMMARIZE_AT).catch((e) => (console.error('compress', String(e)), 0))
    if (cost) await db.prepare('UPDATE users SET total_cost = total_cost + ? WHERE sub = ?').bind(cost, r.user_sub).run()
  }
}

export async function forget(db: D1Database, sub: string, lang: string) {
  await db.batch(['messages', 'summaries', 'reading', 'words', 'evidence', 'graph_progress'].map((t) => db.prepare(`DELETE FROM ${t} WHERE user_sub = ? AND lang = ?`).bind(sub, lang)))
}
