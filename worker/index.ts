// Mundo's API. Static files come from the assets binding; this Worker only
// sees /api/*. Sign-in is login.finereli.com, and only ALLOWED_EMAILS (a
// secret, comma-separated) may use it. Model calls run on each learner's own
// OpenRouter key; the voices are in worker/speech.ts.
import { verifyLogin, type LoginClaims } from './verify-login'
import { DEFAULT_MODEL, MODELS, ModelError, WORKHORSE, complete, stream } from './model'
import { COURSES, courseOf, isLanguage } from './courses'
import { reminder, tutorPrompt } from './prompt'
import { build, compress, compressIdle, forget, insert, messages, validZone } from './timeline'
import { BOOK, Reader, markerStream, story, type Mark } from './books'
import { collect, words } from './words'
import { pushRoutes, sendDue } from './reminders'
import { alertIfNear, judge, map, mapBlock } from './graph'
import { AUDIT_CRON, auditAll } from './audit'
import { type SpeechEnv, say } from './speech'
import { guideTool, usedLine } from './guide'
import appGuide from '../docs/app-guide.md'

export interface Env extends SpeechEnv {
  ASSETS: Fetcher
  DB: D1Database
  ALLOWED_EMAILS?: string
  LOGIN_ISSUER?: string // a stand-in login service, for tests only
  VAPID_PUBLIC_KEY: string
  VAPID_PRIVATE_KEY: string
  VAPID_SUBJECT: string
  ALERT_EMAIL?: SendEmail // Eli's email when a learner nears the end of the map (worker/notify.ts)
  ALERT_TO?: string
  ALERT_FROM?: string
}

// The app guide the tutor reads when asked about the app (worker/guide.ts).
const GUIDE = guideTool(appGuide, 'Mundo')

const AUDIENCE = ['https://mundo.finereli.com', 'http://localhost:5173', 'http://localhost:8787']

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })
const error = (message: string, status: number, code?: string) => json({ error: message, code }, status)

async function signedIn(request: Request, env: Env): Promise<LoginClaims | Response> {
  const user = await verifyLogin(request, { audience: AUDIENCE, issuer: env.LOGIN_ISSUER || undefined })
  if (!user || !user.email_verified) return error('Sign in first', 401)
  const allowed = (env.ALLOWED_EMAILS ?? '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean)
  if (!allowed.includes(user.email.toLowerCase())) return error("Mundo is invite-only for now. Ask Eli to let you in.", 403)
  return user
}

interface UserRow {
  sub: string
  openrouter_key: string | null
  model: string
  lang: string
  notes: string | null
  total_cost: number
  remind_at: string | null
  active: string | null
}
async function userRow(env: Env, sub: string): Promise<UserRow> {
  await env.DB.prepare('INSERT OR IGNORE INTO users (sub, created_at) VALUES (?, ?)').bind(sub, Date.now()).run()
  return (await env.DB.prepare('SELECT * FROM users WHERE sub = ?').bind(sub).first<UserRow>())!
}
const langOf = (u: UserRow) => courseOf(u.lang)
// The courses in their menu: the ones they chose, and always the open one.
function activeOf(u: UserRow): string[] {
  let list: unknown
  try {
    list = JSON.parse(u.active ?? '[]')
  } catch {}
  const codes = (Array.isArray(list) ? list : []).filter((c): c is string => typeof c === 'string' && !!COURSES[c])
  const open = langOf(u).code
  return codes.includes(open) ? codes : [...codes, open]
}
const firstName = (user: LoginClaims) => (user.name || '').split(' ')[0] || 'the learner'

// The settings as the client sees them. The key never leaves.
async function state(env: Env, sub: string) {
  const u = await userRow(env, sub)
  return {
    connected: !!u.openrouter_key,
    lang: langOf(u).code,
    active: activeOf(u),
    courses: Object.values(COURSES).map((c) => ({
      code: c.code,
      name: c.name,
      short: c.short ?? c.name,
      kind: c.kind,
      translit: isLanguage(c) ? (c.translit ?? null) : null,
      math: !isLanguage(c) && !!c.math,
      topics: c.topics,
      intro: c.intro,
    })),
    // Their notes for each course's tutor (migration 0008).
    notes: Object.fromEntries(
      (await env.DB.prepare('SELECT lang, notes FROM course_notes WHERE user_sub = ?').bind(sub).all<{ lang: string; notes: string }>()).results.map((r) => [r.lang, r.notes])
    ),
    remindAt: u.remind_at,
    totalCost: u.total_cost,
    // When they last wrote in each course, for the menu: a learner with
    // several courses going wants to see which one has waited longest.
    last: Object.fromEntries(
      (await env.DB.prepare("SELECT lang, MAX(created_at) AS at FROM messages WHERE user_sub = ? AND role = 'user' GROUP BY lang").bind(sub).all<{ lang: string; at: number }>()).results.map((r) => [r.lang, r.at])
    ),
    // Sessions finished in the last two days, by their Done for today or the
    // tutor's {{end}}, for the menu's check on a course finished today. The
    // app decides, since "today" is their midnight.
    recent: (
      await env.DB.prepare("SELECT lang, created_at AS at, 1 AS done FROM messages WHERE user_sub = ? AND created_at > ? AND ((role = 'user' AND content LIKE 'Done for today%') OR (role = 'assistant' AND content LIKE '%{{end}}%'))")
        .bind(sub, Date.now() - 2 * 86400_000)
        .all<{ lang: string; at: number; done: number }>()
    ).results,
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url)
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request)
    // The kit's log sink (remote-log/), before anyone is signed in: the boot
    // guard in index.html reports a blank screen on a learner's phone here,
    // as [boot] lines in Workers Logs. client-error is the older path, still
    // posted to by pages cached before the switch.
    if ((url.pathname === '/api/client-log' || url.pathname === '/api/client-error') && request.method === 'POST') {
      const text = (await request.text()).slice(0, 20000)
      try {
        const { logs } = JSON.parse(text)
        if (!Array.isArray(logs)) throw 0
        for (const l of logs) console.log('client-log', l.level, String(l.msg).slice(0, 4000))
      } catch {
        console.log('client-log', 'error', text.slice(0, 4000))
      }
      return new Response(null, { status: 204 })
    }
    const pushed = await pushRoutes(request, url, env.DB, env, async () => {
      const user = await signedIn(request, env)
      return user instanceof Response ? user : user.sub
    })
    if (pushed) return pushed
    try {
      return await route(request, env, ctx, url)
    } catch (e) {
      if (!(e instanceof ModelError)) throw e
      return error(e.message, e.code === 'key' ? 400 : e.code === 'credits' ? 402 : 502, e.code)
    }
  },
  // The daily reminders, and compressing quiet conversations (wrangler.jsonc crons).
  async scheduled(event: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(event.cron === AUDIT_CRON ? auditAll(env.DB, env) : Promise.all([sendDue(env.DB, env), compressIdle(env.DB)]))
  },
} satisfies ExportedHandler<Env>

async function route(request: Request, env: Env, ctx: ExecutionContext, url: URL): Promise<Response> {
  const user = await signedIn(request, env)
  if (user instanceof Response) return user
  const sub = user.sub
  const path = url.pathname.slice(4)
  const method = request.method
  const body = async <T>() => (await request.json().catch(() => ({}))) as T
  const tz = validZone(request.headers.get('X-Timezone'))

  if (path === '/state' && method === 'GET') return json(await state(env, sub))
  if (path === '/settings' && method === 'PUT') {
    const b = await body<{ notes?: string; course?: string; lang?: string; active?: string[]; key?: string; remindAt?: string | null }>()
    const u = await userRow(env, sub)
    if (b.remindAt === null || (typeof b.remindAt === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(b.remindAt)))
      await env.DB.prepare('UPDATE users SET remind_at = ?, tz = ? WHERE sub = ?').bind(b.remindAt, tz, sub).run()
    // Opening a course puts it in the menu; taking the open one out of the
    // menu opens the first one left.
    let active = Array.isArray(b.active) ? [...new Set(b.active.filter((c) => typeof c === 'string' && COURSES[c]))] : activeOf(u)
    let open = b.lang && COURSES[b.lang] ? b.lang : u.lang
    if (b.lang && COURSES[b.lang] && !active.includes(b.lang)) active.push(b.lang)
    if (!active.includes(open)) open = active[0] ?? open
    if (!active.length) active = [open]
    if (b.lang || b.active) await env.DB.prepare('UPDATE users SET lang = ?, active = ? WHERE sub = ?').bind(open, JSON.stringify(active), sub).run()
    if (typeof b.notes === 'string' && b.course && COURSES[b.course]) {
      const n = b.notes.trim().slice(0, 4000)
      await (n
        ? env.DB.prepare('INSERT INTO course_notes (user_sub, lang, notes) VALUES (?, ?, ?) ON CONFLICT (user_sub, lang) DO UPDATE SET notes = excluded.notes').bind(sub, b.course, n)
        : env.DB.prepare('DELETE FROM course_notes WHERE user_sub = ? AND lang = ?').bind(sub, b.course)
      ).run()
    }
    if (typeof b.key === 'string') {
      const key = b.key.trim()
      if (!/^sk-or-[\w-]{20,}$/.test(key)) return error("That doesn't look like an OpenRouter key (they start with sk-or-).", 400)
      const check = await fetch('https://openrouter.ai/api/v1/key', { headers: { Authorization: `Bearer ${key}` } })
      if (!check.ok) return error('OpenRouter turned that key down.', 400)
      await env.DB.prepare('UPDATE users SET openrouter_key = ? WHERE sub = ?').bind(key, sub).run()
    }
    return json(await state(env, sub))
  }
  // OpenRouter's sign-in (PKCE): the client has the code and its verifier.
  if (path === '/connect' && method === 'POST') {
    const b = await body<{ code?: string; verifier?: string }>()
    if (!b.code || !b.verifier) return error('Need the code and its verifier', 400)
    const res = await fetch('https://openrouter.ai/api/v1/auth/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: b.code, code_verifier: b.verifier, code_challenge_method: 'S256' }),
    })
    if (!res.ok) return error(`OpenRouter wouldn't connect (${res.status})`, 502)
    const { key } = (await res.json()) as { key?: string }
    if (!key) return error('OpenRouter sent no key', 502)
    await userRow(env, sub)
    await env.DB.prepare('UPDATE users SET openrouter_key = ? WHERE sub = ?').bind(key, sub).run()
    return json(await state(env, sub))
  }
  if (path === '/key' && method === 'DELETE') {
    await env.DB.prepare('UPDATE users SET openrouter_key = NULL WHERE sub = ?').bind(sub).run()
    return json(await state(env, sub))
  }

  // A word or phrase in the course voice, for the [[...]] buttons. The
  // language is the learner's, or ?lang= for a message from before a switch.
  if (path === '/say' && method === 'GET') {
    const t = (url.searchParams.get('t') ?? '').trim()
    if (!t || t.length > 300) return error('Say what?', 400)
    const sayLang = COURSES[url.searchParams.get('lang') ?? ''] ?? langOf(await userRow(env, sub))
    if (!sayLang.speech) return error('Nothing to say here', 400)
    const audio = await say(env, { speech: sayLang.speech }, t).catch((e) => (console.error('say', String(e)), null))
    if (!audio) return error("The voice didn't answer. Try again in a moment.", 502)
    return new Response(audio, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'private, max-age=31536000, immutable' } })
  }

  const u = await userRow(env, sub)
  // The app names the course on every chat request (?c=), so it can show a
  // switch at once without waiting for Settings to save it.
  const lang = COURSES[url.searchParams.get('c') ?? ''] ?? langOf(u)

  if (path === '/chat' && method === 'GET') return json({ messages: await messages(env.DB, sub, lang.code, Number(url.searchParams.get('after') ?? -1)) })
  if (path === '/chat' && method === 'DELETE') {
    await forget(env.DB, sub, lang.code)
    return json({ messages: [] })
  }
  if ((path === '/chat' || path === '/prompt') && method === 'POST') {
    const b = await body<{ text?: string }>()
    const text = String(b.text ?? '').trim().slice(0, 8000)
    if (!text) return error('Say something first', 400)
    if (!u.openrouter_key) return error('Connect OpenRouter first, in Settings.', 400, 'key')
    // The tutor is Sonnet: the prompt is written and tuned for it.
    const model = MODELS[DEFAULT_MODEL]
    const mapNotes = await map(env.DB, sub, lang.code).then((m) => mapBlock(m, lang.code)).catch((e) => (console.error('map', String(e)), ''))
    const notes = await env.DB.prepare('SELECT notes FROM course_notes WHERE user_sub = ? AND lang = ?').bind(sub, lang.code).first<string>('notes')
    const system = tutorPrompt(lang, firstName(user), notes ?? '')
    const marks = (await env.DB.prepare('SELECT story, next, updated_at FROM reading WHERE user_sub = ? AND lang = ? AND book = ?').bind(sub, lang.code, BOOK.id).all<Mark>()).results
    const reader = new Reader(isLanguage(lang) && lang.book ? marks : [])
    const now = Date.now()
    // The learner's message goes in first, so the request is built from the
    // table; it comes out again if the reply fails, and the app gives the
    // text back to them.
    await env.DB.batch([insert(env.DB, sub, lang.code, 'user', text, now, tz), env.DB.prepare('UPDATE users SET tz = ? WHERE sub = ?').bind(tz, sub)])
    const mine = await env.DB.prepare("SELECT MAX(seq) AS s FROM messages WHERE user_sub = ? AND lang = ? AND role = 'user'").bind(sub, lang.code).first<number>('s')
    const turns = await build(env.DB, sub, lang.code, system, model.id, reminder(lang, reader.state(), mapNotes))
    const request = { model: model.id, max_tokens: 8000, messages: turns, tools: [GUIDE.definition] }
    if (path === '/prompt') {
      await env.DB.prepare('DELETE FROM messages WHERE user_sub = ? AND lang = ? AND seq = ?').bind(sub, lang.code, mine).run()
      return json(request)
    }
    return reply(env, ctx, sub, lang.code, u, request, mine!, firstName(user), tz, reader)
  }
  // The word list: everything the tutor gave them to hear, with English.
  if (path === '/words' && method === 'GET') {
    if (!isLanguage(lang)) return json({ words: [] })
    const cost = await collect(env.DB, sub, lang.code, u.openrouter_key).catch((e) => (console.error('words', String(e)), 0))
    if (cost) await env.DB.prepare('UPDATE users SET total_cost = total_cost + ? WHERE sub = ?').bind(cost, sub).run()
    return json({ words: await words(env.DB, sub, lang.code) })
  }
  // Where the learner is on the concept graph (worker/graph.ts), after
  // reading anything not judged yet.
  if (path === '/graph' && method === 'GET') {
    let cost = 0
    for (let i = 0; i < 10; i++) {
      const before = await env.DB.prepare('SELECT judged_seq FROM graph_progress WHERE user_sub = ? AND lang = ?').bind(sub, lang.code).first<number>('judged_seq')
      cost += await judge(env.DB, sub, lang.code, u.openrouter_key)
      const after = await env.DB.prepare('SELECT judged_seq FROM graph_progress WHERE user_sub = ? AND lang = ?').bind(sub, lang.code).first<number>('judged_seq')
      if (after === before) break
    }
    if (cost) await env.DB.prepare('UPDATE users SET total_cost = total_cost + ? WHERE sub = ?').bind(cost, sub).run()
    const m = await map(env.DB, sub, lang.code)
    await alertIfNear(env.DB, env, sub, lang.code, m).catch((e) => console.error('alert', String(e)))
    return json(m)
  }
  // English for a passage, for the card's translation. Made once, kept for everyone.
  if (path === '/translate' && method === 'GET') {
    const s = story(url.searchParams.get('story') ?? '')
    const n = Number(url.searchParams.get('n')) - 1
    if (!s || !(n >= 0 && n < s.passages.length)) return error('No such passage', 404)
    const have = await env.DB.prepare('SELECT text FROM translations WHERE book = ? AND story = ? AND n = ?').bind(BOOK.id, s.id, n).first<string>('text')
    if (have) return json({ text: have })
    if (!u.openrouter_key) return error('Connect OpenRouter first, in Settings.', 400, 'key')
    const context = s.passages.slice(Math.max(0, n - 2), n).join('\n')
    const r = await complete(
      u.openrouter_key,
      WORKHORSE,
      `You translate passages of "${BOOK.title}" (${BOOK.by}), a book of children's stories, into English for someone learning Portuguese. Translate closely enough that they can match the English to the Portuguese sentence by sentence, but in natural English. Keep the line breaks. Reply with the translation only.`,
      `${context ? `What came just before, for context (don't translate it):\n${context}\n\n` : ''}Translate this, from "${s.title}":\n${s.passages[n]}`,
      1500
    )
    if (!r.text) return error("The translation didn't come. Try again.", 502)
    await env.DB.batch([
      env.DB.prepare('INSERT OR REPLACE INTO translations (book, story, n, text) VALUES (?, ?, ?, ?)').bind(BOOK.id, s.id, n, r.text),
      env.DB.prepare('UPDATE users SET total_cost = total_cost + ? WHERE sub = ?').bind(r.cost, sub),
    ])
    return json({ text: r.text })
  }
  return error('Not found', 404)
}

// The reply, streamed as server-sent events: {t} for each piece, then {done,
// messages, totalCost} once it's saved, or {error}. It runs past the
// response if the phone sleeps mid-reply, so the answer is still saved.
function reply(env: Env, ctx: ExecutionContext, sub: string, lang: string, u: UserRow, request: Record<string, unknown>, mine: number, learner: string, tz: string, reader: Reader): Response {
  const { readable, writable } = new TransformStream<Uint8Array>()
  const writer = writable.getWriter()
  const enc = new TextEncoder()
  let open = true
  const send = (o: unknown) => {
    if (!open) return
    writer.write(enc.encode(`data: ${JSON.stringify(o)}\n\n`)).catch(() => (open = false))
  }
  const work = (async () => {
    try {
      // Markers for passages become the passages, in the stream and in what's saved.
      let text = ''
      const out = markerStream(
        (m) => reader.resolve(m),
        (t) => {
          text += t
          send({ t })
        }
      )
      const { tools: _, ...ask } = request
      const r = await stream(u.openrouter_key!, ask, out.push, [GUIDE])
      out.end()
      // In Workers Logs: what the cache saved on each reply (cached and
      // written are parts of in).
      console.log(JSON.stringify({ event: 'usage', who: sub.slice(0, 6), course: lang, model: request.model, ...r.usage }))
      text = text.replace(/\n{3,}/g, '\n\n').trim()
      // The history keeps only what the tutor said, so a note records that it
      // read the guide; otherwise it rechecks next turn. The app hides it.
      if (text) text = usedLine(r.used) + text
      if (!text) throw new ModelError('The tutor sent back nothing. Try again.', 'model')
      const now = Date.now()
      await env.DB.batch([
        insert(env.DB, sub, lang, 'assistant', text, now, tz),
        ...[...reader.changed].map((id) =>
          env.DB.prepare('INSERT OR REPLACE INTO reading (user_sub, lang, book, story, next, updated_at) VALUES (?, ?, ?, ?, ?, ?)').bind(sub, lang, BOOK.id, id, reader.marks.get(id), id === reader.current ? now + 1 : now)
        ),
      ])
      await env.DB.prepare('UPDATE users SET total_cost = total_cost + ? WHERE sub = ?').bind(r.usage.cost, sub).run()
      const saved = await messages(env.DB, sub, lang, mine - 1)
      const total = await env.DB.prepare('SELECT total_cost FROM users WHERE sub = ?').bind(sub).first<number>('total_cost')
      send({ done: true, messages: saved, totalCost: total })
      open && (await writer.close().catch(() => {}))
      open = false
      const cost =
        (await compress(env.DB, sub, courseOf(lang), u.openrouter_key!, learner).catch((e) => (console.error('compress', String(e)), 0))) +
        (isLanguage(courseOf(lang)) ? await collect(env.DB, sub, lang, u.openrouter_key).catch((e) => (console.error('words', String(e)), 0)) : 0) +
        (await judge(env.DB, sub, lang, u.openrouter_key).catch((e) => (console.error('judge', String(e)), 0)))
      await alertIfNear(env.DB, env, sub, lang, await map(env.DB, sub, lang)).catch((e) => console.error('alert', String(e)))
      if (cost) await env.DB.prepare('UPDATE users SET total_cost = total_cost + ? WHERE sub = ?').bind(cost, sub).run()
    } catch (e) {
      await env.DB.prepare('DELETE FROM messages WHERE user_sub = ? AND lang = ? AND seq = ?').bind(sub, lang, mine).run()
      send({ error: e instanceof Error ? e.message : String(e), code: e instanceof ModelError ? e.code : 'model' })
    } finally {
      open && (await writer.close().catch(() => {}))
      open = false
    }
  })()
  ctx.waitUntil(work)
  return new Response(readable, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' } })
}
