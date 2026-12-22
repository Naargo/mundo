// The daily reminder: a push notification at the learner's chosen time, built
// from what they've been learning. The subscription routes follow pwa-kit's
// push/functions/push-routes.ts with a user column, since Mundo has many
// learners; the encryption is the kit's web-push.ts, unchanged.
import { sendPush, type PushSub, type Vapid } from './web-push'
import { WORKHORSE, complete } from './model'
import { courseOf } from './courses'
import type { Subject } from './subjects'
import { validZone } from './timeline'

export type VapidEnv = Vapid
const ok = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })

type Sub = { endpoint?: string; keys?: { p256dh?: string; auth?: string } }

// /api/push/*. Renew comes from the service worker, which has no session:
// it only replaces an endpoint already stored (knowing a live endpoint is the
// proof). The rest need the signed-in learner, `sub` (null when signed out).
export async function pushRoutes(request: Request, url: URL, db: D1Database, vapid: Vapid, sub: () => Promise<string | Response>): Promise<Response | null> {
  const path = url.pathname
  if (!path.startsWith('/api/push/')) return null
  const post = request.method === 'POST'
  if (path === '/api/push/key') return ok({ key: vapid.VAPID_PUBLIC_KEY })
  if (path === '/api/push/renew' && post) {
    const b = (await request.json().catch(() => ({}))) as { old?: string; sub?: Sub }
    const s = b.sub
    if (!b.old || !s?.endpoint || !s.keys?.p256dh || !s.keys?.auth) return ok({ error: 'bad subscription' }, 400)
    const row = await db.prepare('SELECT user_sub FROM push_subs WHERE endpoint = ?').bind(b.old).first<string>('user_sub')
    if (!row) return ok({ error: 'unknown subscription' }, 404)
    await db.batch([db.prepare('DELETE FROM push_subs WHERE endpoint = ?').bind(b.old), upsert(db, row, s)])
    return ok({ ok: true })
  }
  const who = await sub()
  if (who instanceof Response) return who
  if (path === '/api/push/subscribe' && post) {
    const s = (await request.json().catch(() => ({}))) as Sub
    if (!s.endpoint || !s.keys?.p256dh || !s.keys?.auth) return ok({ error: 'bad subscription' }, 400)
    await upsert(db, who, s).run()
    return ok({ ok: true })
  }
  if (path === '/api/push/unsubscribe' && post) {
    const s = (await request.json().catch(() => ({}))) as { endpoint?: string }
    await db.prepare('DELETE FROM push_subs WHERE endpoint = ? AND user_sub = ?').bind(s.endpoint ?? '', who).run()
    return ok({ ok: true })
  }
  // "Send one now" in Settings: a real reminder, built the way the daily one is.
  if (path === '/api/push/test' && post) return ok(await remind(db, vapid, who))
  return ok({ error: 'not found' }, 404)
}

const upsert = (db: D1Database, who: string, s: Sub) =>
  db
    .prepare('INSERT INTO push_subs (endpoint, user_sub, p256dh, auth, created_at) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT(endpoint) DO UPDATE SET user_sub = ?2, p256dh = ?3, auth = ?4')
    .bind(s.endpoint, who, s.keys!.p256dh, s.keys!.auth, Date.now())

// Send to every device of one learner; forget the ones the push service says are gone.
async function fanOut(db: D1Database, who: string, payload: unknown, vapid: Vapid) {
  const subs = (await db.prepare('SELECT endpoint, p256dh, auth FROM push_subs WHERE user_sub = ?').bind(who).all<PushSub>()).results
  let sent = 0
  let failed = 0
  await Promise.all(
    subs.map(async (s) => {
      try {
        const status = await sendPush(s, payload, vapid)
        if (status === 404 || status === 410) await db.prepare('DELETE FROM push_subs WHERE endpoint = ?').bind(s.endpoint).run()
        if (status >= 200 && status < 300) sent++
        else failed++
      } catch {
        failed++
      }
    })
  )
  return { sent, failed }
}

// What the reminder says. Something they met recently and got the hang of,
// a notch easier than the newest or hardest thing, so they recognize it at a
// glance and feel they know some of the language: an invitation, not a quiz.
const REMINDER_SYSTEM = (lang: string) =>
  `You write the daily reminder notification for a ${lang} learner who studies by chatting with a tutor. From the recent conversation, pick one word or short phrase they met recently and handled well. Not the newest or hardest thing they're working on: something a notch easier, that they'll recognize and understand at a glance. Build a short, friendly line around it that invites them back for a few minutes today. The conversation is from before, with times; the line at the end says what time it is now. Write for now: don't echo how the last session ended (no goodbyes, no "see you tomorrow", no "good stopping point"), and if it's been more than a day, it's fine to say so warmly. Write it in English with the ${lang} word or phrase dropped in, plus any other ${lang} words the conversation shows they already know well. The line should read at a glance on a lock screen, so match what they can actually read: if they're still building their first sentences, a whole ${lang} sentence looks like a wall even when they know each word. Write whole sentences in ${lang} only once the conversation shows them reading sentences like it easily. No guilt, no streaks, no exclamation pile-ups. Title at most 40 characters, body at most 110. Reply with JSON only: {"title": "...", "body": "..."}`

// For a subject: an idea they worked out, not a word to recognize.
const SUBJECT_REMINDER = (s: Subject) =>
  `You write the daily reminder notification for someone learning ${s.about} by chatting with a tutor who has them work things out. From the recent conversation, pick one idea they worked out recently and handled well. Not the newest or hardest thing they're working on: something a notch easier, that they'll recognize at a glance. Build a short, friendly line around it that invites them back for a few minutes today; a tiny example they can answer in their head is good, if it reads at a glance. The conversation is from before, with times; the line at the end says what time it is now. Write for now: don't echo how the last session ended (no goodbyes, no "see you tomorrow", no "good stopping point"), and if it's been more than a day, it's fine to say so warmly. No guilt, no streaks, no exclamation pile-ups. Title at most 40 characters, body at most 110. Reply with JSON only: {"title": "...", "body": "..."}`
const fallback = (lang: string) => ({ title: courseOf(lang).fallback, body: 'A few minutes with your tutor today.' })

// A message's time as the learner saw it: "Wed 16 Dec, 21:10".
const when = (ms: number, tz: string) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: validZone(tz), weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ms))

async function reminderText(db: D1Database, who: string, key: string | null, lang: string, tz: string, now = Date.now()): Promise<{ title: string; body: string; cost: number }> {
  if (!key) return { ...fallback(lang), cost: 0 }
  const recent = (
    await db.prepare('SELECT role, content, created_at FROM messages WHERE user_sub = ? AND lang = ? ORDER BY seq DESC LIMIT 40').bind(who, lang).all<{ role: string; content: string; created_at: number }>()
  ).results.reverse()
  if (!recent.length) return { ...fallback(lang), cost: 0 }
  let convo = recent
    .map((m) => `[${when(m.created_at, tz)}] ${m.role === 'user' ? 'Learner' : 'Tutor'}: ${m.content.replace(/<passage[\s\S]*?<\/passage>/g, '[a passage of the book]')}`)
    .join('\n\n')
  if (convo.length > 14000) convo = convo.slice(-14000)
  // The conversation is from before; the notification goes out now. Without
  // the times, the writer echoed the tutor's "Até amanhã" a day late.
  const last = recent.at(-1)!.created_at
  const hours = Math.round((now - last) / 3600_000)
  const ago = hours < 36 ? `${hours} hours ago` : `${Math.round(hours / 24)} days ago`
  convo += `\n\n---\nNow: ${when(now, tz)}. They last practised ${ago}, and haven't yet today. The notification goes out now.`
  const c = courseOf(lang)
  const r = await complete(key, WORKHORSE, c.kind === 'language' ? REMINDER_SYSTEM(c.name) : SUBJECT_REMINDER(c), convo, 400).catch(() => null)
  if (!r) return { ...fallback(lang), cost: 0 }
  try {
    const j = JSON.parse(r.text.replace(/^```(?:json)?\s*|\s*```$/g, '')) as { title?: string; body?: string }
    // The tutor's [[hear-it]] brackets mean nothing on a lock screen.
    const plain = (t: string) => t.replace(/\[\[|\]\]/g, '')
    if (j.title && j.body) return { title: plain(j.title).slice(0, 60), body: plain(j.body).slice(0, 160), cost: r.cost }
  } catch {}
  return { ...fallback(lang), cost: r.cost }
}

// One reminder a day, however many courses they keep: it's about the course
// they practised last, and a tap opens that course.
async function remind(db: D1Database, vapid: Vapid, who: string) {
  const u = await db.prepare('SELECT openrouter_key, lang, tz FROM users WHERE sub = ?').bind(who).first<{ openrouter_key: string | null; lang: string; tz: string | null }>()
  const last = await db.prepare("SELECT lang FROM messages WHERE user_sub = ? AND role = 'user' ORDER BY created_at DESC LIMIT 1").bind(who).first<string>('lang')
  const code = courseOf(last ?? u?.lang).code
  const t = await reminderText(db, who, u?.openrouter_key ?? null, code, u?.tz ?? 'Europe/Lisbon')
  if (t.cost) await db.prepare('UPDATE users SET total_cost = total_cost + ? WHERE sub = ?').bind(t.cost, who).run()
  return fanOut(db, who, { title: t.title, body: t.body, tag: 'reminder', url: `/#/c/${code}` }, vapid)
}

// Local date and minutes past midnight in a time zone.
function local(now: Date, tz: string) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: validZone(tz), year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now).map((x) => [x.type, x.value]))
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) }
}

// Every 15 minutes (wrangler.jsonc crons): anyone whose reminder time has
// come in the last two hours, who hasn't had one today and hasn't written to
// the tutor today, gets one.
export async function sendDue(db: D1Database, vapid: Vapid, now = new Date()) {
  const rows = (
    await db
      .prepare('SELECT u.sub, u.remind_at, u.tz, u.reminded_on, u.lang FROM users u WHERE u.remind_at IS NOT NULL AND EXISTS (SELECT 1 FROM push_subs p WHERE p.user_sub = u.sub)')
      .all<{ sub: string; remind_at: string; tz: string | null; reminded_on: string | null; lang: string }>()
  ).results
  for (const r of rows) {
    const m = r.remind_at.match(/^(\d{1,2}):(\d{2})$/)
    if (!m) continue
    const at = Number(m[1]) * 60 + Number(m[2])
    const l = local(now, r.tz ?? 'Europe/Lisbon')
    if (r.reminded_on === l.date || l.minutes < at || l.minutes > at + 120) continue
    // Practised today already (their local day): no need.
    const last = await db.prepare("SELECT MAX(created_at) AS t FROM messages WHERE user_sub = ? AND role = 'user'").bind(r.sub).first<number>('t')
    if (last && local(new Date(last), r.tz ?? 'Europe/Lisbon').date === l.date) {
      await db.prepare('UPDATE users SET reminded_on = ? WHERE sub = ?').bind(l.date, r.sub).run()
      continue
    }
    await db.prepare('UPDATE users SET reminded_on = ? WHERE sub = ?').bind(l.date, r.sub).run()
    await remind(db, vapid, r.sub).catch((e) => console.error('remind', r.sub.slice(0, 6), String(e)))
  }
}
