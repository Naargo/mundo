// The weekly check of the familiarity judge. Haiku judges every message
// cheaply and a little loosely; once a week Opus rereads a sample of each
// learner's week with Haiku's verdicts beside it, corrects the evidence
// where it disagrees, and Eli gets an email only when they disagree often.
// It runs on the learner's own key, like everything else.
import { MODELS, complete } from './model'
import { type NotifyEnv, notify } from './notify'
import type { Language } from './languages'
import type { Subject } from './subjects'
import { widgetReads } from '../src/lib/widgets'
import { courseOf } from './courses'

export const AUDIT_CRON = '41 3 * * 1'
const SAMPLE = 20
const WEEK = 8 * 86400_000

const SYSTEM = (lang: Language) => `You check the work of a cheaper model that tracks what a learner of ${lang.name} can do, from their messages in a chat with their tutor. For each message you get the tutor's message before it, the learner's message, and the rows the tracker recorded. A row is a word crossed with the grammar that makes the form (${lang.judge.cells}), or a grammar concept on its own (key "grammar"), or something they said they know (kind "claim"), with a verdict:
- built: they produced it themselves, right for what they meant. Typos and missing accents that leave the word recognizable count as built.
- echo: they repeated it from the tutor's message just before.
- wrong: this word is the wrong form or the wrong word for what they meant; "fix" has the right form. A mistake elsewhere in the message doesn't make this word wrong.
- claim: they said they know it.
The standard is ${lang.standard}.
Rows can also be plain mistakes: a word that isn't there, English counted as ${lang.name}, a form filed under the wrong cell.

Correct only what's clearly wrong; when a verdict is arguable, leave it. Reply with JSON only:
{"changes": [{"row": 12, "v": "built" | "echo" | "wrong" | "claim" | "delete", "fix": "only for wrong"}], "agreement": the share of rows you'd leave as they are (0 to 1), "note": "a sentence or two on what the tracker gets wrong, if there's a pattern, or an empty string"}`

// For a subject: rows are concepts the learner showed, with a quote.
const SUBJECT_SYSTEM = (s: Subject) => `You check the work of a cheaper model that tracks what a learner understands of ${s.about}, from their messages in a chat with their tutor. For each message you get the tutor's message before it, the learner's message, and the rows the tracker recorded. A row is a concept the message shows them using, with a quote of what they wrote, or something they said they know (kind "claim"), with a verdict:
- built: they did it themselves and got it right: named it, applied it to a new case, predicted right, or explained it.
- echo: they said back what the tutor had just told them, or answered a question that gave the answer away.
- wrong: they tried and got it wrong; "fix" has the right answer.
- claim: they said they know it.
${widgetReads(s.widgets)}
${s.judge.incidental}
Rows can also be plain mistakes: a concept the message doesn't show, or the wrong concept for what it shows.

Correct only what's clearly wrong; when a verdict is arguable, leave it. Reply with JSON only:
{"changes": [{"row": 12, "v": "built" | "echo" | "wrong" | "claim" | "delete", "fix": "only for wrong"}], "agreement": the share of rows you'd leave as they are (0 to 1), "note": "a sentence or two on what the tracker gets wrong, if there's a pattern, or an empty string"}`

interface Ev {
  row: number
  seq: number
  concept: string
  key: string
  kind: string
  form: string | null
  fix: string | null
}

export async function audit(db: D1Database, env: NotifyEnv, sub: string, lang: string, key: string, now = Date.now()): Promise<void> {
  const ev = (
    await db
      .prepare("SELECT rowid AS row, seq, concept, key, kind, form, fix FROM evidence WHERE user_sub = ? AND lang = ? AND kind != 'shown' AND created_at > ? ORDER BY seq DESC")
      .bind(sub, lang, now - WEEK)
      .all<Ev>()
  ).results
  const seqs = [...new Set(ev.map((e) => e.seq))].slice(0, SAMPLE).sort((a, b) => a - b)
  if (!seqs.length) return
  const msgs = (
    await db
      .prepare(`SELECT seq, role, content FROM messages WHERE user_sub = ? AND lang = ? AND seq IN (${seqs.flatMap((s) => [s - 1, s]).join(',')}) ORDER BY seq`)
      .bind(sub, lang)
      .all<{ seq: number; role: string; content: string }>()
  ).results
  const text = (seq: number) => (msgs.find((m) => m.seq === seq)?.content ?? '').replace(/<passage[\s\S]*?<\/passage>/g, '[a passage of the book]')
  const rows = ev.filter((e) => seqs.includes(e.seq))
  const user = seqs
    .map(
      (s) =>
        `## Message ${s}\nTutor before: ${text(s - 1).slice(-1500) || '(nothing)'}\nLearner: ${text(s)}\nRows:\n${rows
          .filter((e) => e.seq === s)
          .map((e) => `row ${e.row}: "${e.form ?? ''}" = ${e.concept} × ${e.key}: ${e.kind}${e.fix ? ` (fix: ${e.fix})` : ''}`)
          .join('\n')}`
    )
    .join('\n\n')
  const c = courseOf(lang)
  const r = await complete(key, MODELS.opus.id, c.kind === 'language' ? SYSTEM(c) : SUBJECT_SYSTEM(c), user, 4000, true)
  let out: { changes?: Array<{ row: number; v: string; fix?: string }>; agreement?: number; note?: string }
  try {
    out = JSON.parse(r.text.replace(/^```(?:json)?\s*|\s*```$/g, '').trim())
  } catch {
    console.error('audit: no JSON')
    return
  }
  const mine = new Set(rows.map((e) => e.row))
  const changes = (out.changes ?? []).filter((c) => mine.has(c.row) && ['built', 'echo', 'wrong', 'claim', 'delete'].includes(c.v))
  const stmts = changes.map((c) =>
    c.v === 'delete'
      ? db.prepare('DELETE FROM evidence WHERE rowid = ? AND user_sub = ?').bind(c.row, sub)
      : db.prepare('UPDATE evidence SET kind = ?, fix = ? WHERE rowid = ? AND user_sub = ?').bind(c.v, c.v === 'wrong' ? (c.fix ?? null) : null, c.row, sub)
  )
  const agreement = typeof out.agreement === 'number' ? out.agreement : 1 - changes.length / Math.max(rows.length, 1)
  stmts.push(
    db
      .prepare('INSERT INTO audits (user_sub, lang, at, checked, changed, agreement, note, cost) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(sub, lang, now, rows.length, changes.length, agreement, out.note ?? null, r.cost),
    db.prepare('UPDATE users SET total_cost = total_cost + ? WHERE sub = ?').bind(r.cost, sub)
  )
  await db.batch(stmts)
  if (agreement < 0.85)
    await notify(
      env,
      'Mundo',
      `Mundo: the familiarity judge was off this week`,
      `Opus rechecked ${rows.length} of a learner's verdicts from the last week and changed ${changes.length} (agreement ${Math.round(agreement * 100)}%). The corrections are applied.\n\n${out.note || ''}\n\nThe judge's prompt is ${c.kind === 'language' ? 'JUDGE' : 'SUBJECT_JUDGE'} in mundo/worker/graph.ts.`
    )
}

export async function auditAll(db: D1Database, env: NotifyEnv): Promise<void> {
  const users = (
    await db
      .prepare("SELECT DISTINCT e.user_sub AS sub, e.lang AS lang, u.openrouter_key AS key FROM evidence e JOIN users u ON u.sub = e.user_sub WHERE e.created_at > ? AND e.kind != 'shown' AND u.openrouter_key IS NOT NULL")
      .bind(Date.now() - WEEK)
      .all<{ sub: string; lang: string; key: string }>()
  ).results
  for (const u of users) await audit(db, env, u.sub, u.lang, u.key).catch((e) => console.error('audit', String(e)))
}
