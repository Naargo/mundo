// The word list: every word and phrase the tutor wrote in [[...]] for the
// learner to hear, in the order it first came up, with English. Haiku
// translates new ones in batches, given the message each came from, since
// "fruta" needs no context but "vez" does.
import { WORKHORSE, complete } from './model'
import { DEFAULT_LANG, LANGUAGES } from './languages'

export interface Word {
  text: string
  en: string | null
  seq: number
  created_at: number
}

const SAY = /\[\[([^\[\]\n]{1,300})\]\]/g
export const wordKey = (t: string) => t.toLowerCase().replace(/[.!?,;:…"]+$/u, '').trim()

interface Row {
  key: string
  text: string
  en: string | null
  first_seq: number
  ord: number
  created_at: number
}

// Adds the words of any message not yet looked at, and English for the ones
// still without it when there's a key to pay for it. Returns what that cost.
export async function collect(db: D1Database, sub: string, lang: string, key: string | null): Promise<number> {
  const seen = await db.prepare('SELECT COALESCE(MAX(first_seq), -1) AS s FROM words WHERE user_sub = ? AND lang = ?').bind(sub, lang).first<number>('s')
  // Messages after the last one with a new word; a message with no new word is
  // read again next time, which costs nothing but a regex.
  const msgs = (
    await db
      .prepare("SELECT seq, content, created_at FROM messages WHERE user_sub = ? AND lang = ? AND role = 'assistant' AND seq > ? ORDER BY seq")
      .bind(sub, lang, seen ?? -1)
      .all<{ seq: number; content: string; created_at: number }>()
  ).results
  const have = new Set((await db.prepare('SELECT key FROM words WHERE user_sub = ? AND lang = ?').bind(sub, lang).all<{ key: string }>()).results.map((r) => r.key))
  const fresh: Array<Row & { context: string }> = []
  for (const m of msgs) {
    let ord = 0
    for (const hit of m.content.matchAll(SAY)) {
      // [[?cabin | first word]]: the word, without the button's label.
      const text = hit[1].split('|')[0].replace(/[*?]/g, '').trim()
      const k = wordKey(text)
      if (!k || have.has(k)) continue
      have.add(k)
      const at = hit.index ?? 0
      fresh.push({ key: k, text, en: null, first_seq: m.seq, ord: ord++, created_at: m.created_at, context: m.content.slice(Math.max(0, at - 300), at + 200) })
    }
  }
  if (fresh.length) {
    const insert = db.prepare('INSERT OR IGNORE INTO words (user_sub, lang, key, text, en, first_seq, ord, created_at) VALUES (?, ?, ?, ?, NULL, ?, ?, ?)')
    await db.batch(fresh.map((w) => insert.bind(sub, lang, w.key, w.text, w.first_seq, w.ord, w.created_at)))
  }
  if (!key) return 0
  // English for everything still without it, a batch at a time.
  const missing = (await db.prepare('SELECT key, text, first_seq FROM words WHERE user_sub = ? AND lang = ? AND en IS NULL ORDER BY first_seq, ord LIMIT 120').bind(sub, lang).all<{ key: string; text: string; first_seq: number }>()).results
  let cost = 0
  for (let i = 0; i < missing.length; i += 40) {
    const batch = missing.slice(i, i + 40)
    const contexts = await contextFor(db, sub, lang, batch, fresh)
    const list = batch.map((w, j) => `${j + 1}. ${w.text}\n   (from: ${contexts[j].replace(/\s+/g, ' ')})`).join('\n')
    const r = await complete(
      key,
      WORKHORSE,
      `You give short English translations of ${(LANGUAGES[lang] ?? LANGUAGES[DEFAULT_LANG]).name} words and phrases for a learner's word list. For each item, translate it as it was meant in the tutor's message it came from: a few words, no explanations, nothing in the original language. Reply with a JSON array of strings, one per item, in order, and nothing else.`,
      list,
      2000
    )
    cost += r.cost
    let en: unknown
    try {
      en = JSON.parse(r.text.replace(/^```(?:json)?\s*|\s*```$/g, ''))
    } catch {
      continue
    }
    if (!Array.isArray(en) || en.length !== batch.length) continue
    const update = db.prepare('UPDATE words SET en = ? WHERE user_sub = ? AND lang = ? AND key = ?')
    await db.batch(batch.map((w, j) => update.bind(String(en[j] ?? '').slice(0, 200) || null, sub, lang, w.key)))
  }
  return cost
}

// The stretch of the message around each word, for its translation.
async function contextFor(db: D1Database, sub: string, lang: string, words: Array<{ key: string; text: string; first_seq: number }>, fresh: Array<{ key: string; context: string }>) {
  const known = new Map(fresh.map((f) => [f.key, f.context]))
  const out: string[] = []
  for (const w of words) {
    let c = known.get(w.key)
    if (c == null) {
      const m = await db.prepare('SELECT content FROM messages WHERE user_sub = ? AND lang = ? AND seq = ?').bind(sub, lang, w.first_seq).first<string>('content')
      const at = m ? m.indexOf(`[[${w.text}`) : -1
      c = m ? m.slice(Math.max(0, at - 300), at + 200) : ''
    }
    out.push(c.slice(0, 500))
  }
  return out
}

export async function words(db: D1Database, sub: string, lang: string): Promise<Word[]> {
  return (await db.prepare('SELECT text, en, first_seq AS seq, created_at FROM words WHERE user_sub = ? AND lang = ? ORDER BY first_seq, ord').bind(sub, lang).all<Word>()).results
}
