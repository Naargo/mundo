// The tutor, client side. The server holds the OpenRouter key and makes every
// model call; this keeps the settings it reports, the conversation, and the
// voice for the [[...]] buttons. The streaming and the OpenRouter sign-in
// come from Slow Reader's lib/companion.svelte.ts.
import { api, apiJson } from './api'
import type { Translit } from './translit'
import { same } from './widgets'
import { closes } from './markdown'

// Done for today, as Chat.svelte and worker/prompt.ts send it.
const DONE = 'Done for today.'

export interface Word {
  text: string
  en: string | null
  seq: number
  created_at: number
}
export interface Message {
  seq: number
  role: 'user' | 'assistant'
  content: string
  created_at: number
}
export interface Course {
  code: string
  name: string
  short: string // for the title bar
  kind: 'language' | 'subject'
  translit: Translit | null
  math: boolean // the box mixes text and math, and messages draw LaTeX
  topics: Array<{ label: string; hint: string }>
  intro: { title: string; body: string; small: string }
}
interface State {
  connected: boolean
  lang: string // the open course
  active: string[] // the courses in the menu
  courses: Course[]
  notes: Record<string, string> // per course
  remindAt: string | null
  totalCost: number
  last: Record<string, number> // when they last wrote, per course
  recent: Array<{ lang: string; at: number; done: number }> // their Done for today of the last two days
}

export class TutorError extends Error {
  constructor(
    message: string,
    public code?: string
  ) {
    super(message)
  }
}
async function failure(res: Response): Promise<TutorError> {
  const e = (await res.json().catch(() => ({}))) as { error?: string; code?: string }
  return new TutorError(e.error || `Something went wrong (${res.status})`, e.code)
}

class Tutor {
  state = $state<State | null>(null)
  messages = $state<Message[] | null>(null) // null while loading
  messagesFor = $state<string | null>(null) // the course they belong to
  // Each course's conversation as last loaded, so switching back is instant.
  #cache = new Map<string, Message[]>()
  busy = $state(false) // a reply is streaming
  notice = $state<string | null>(null)
  playing = $state<string | null>(null)
  words = $state<Word[] | null>(null)
  // Latin-to-Cyrillic typing, per language, on this device. On unless turned off.
  typing = $state<Record<string, boolean>>(JSON.parse(localStorage.getItem('mundo.typing') ?? '{}'))

  // Every chat request names its course, so a switch never waits on saving it.
  get #c() {
    return encodeURIComponent(this.state?.lang ?? '')
  }

  get course() {
    return this.state?.courses.find((c) => c.code === this.state?.lang) ?? null
  }

  setTyping(code: string, on: boolean) {
    this.typing = { ...this.typing, [code]: on }
    localStorage.setItem('mundo.typing', JSON.stringify(this.typing))
  }

  // Each course has its own conversation; switching shows that one at once:
  // the copy from last time if there is one, while the server catches up.
  async setLang(code: string) {
    if (!this.state || code === this.state.lang) return
    this.state.lang = code
    if (!this.state.active.includes(code)) this.state.active = [...this.state.active, code]
    this.show(code, this.#cache.get(code) ?? null)
    this.words = null
    const saving = apiJson<State>('/api/settings', { method: 'PUT', body: { lang: code } }).then((st) => {
      if (this.state?.lang === code) this.state = st
    })
    await Promise.all([saving, this.loadMessages(code)])
  }

  private show(code: string, messages: Message[] | null) {
    this.messages = messages
    this.messagesFor = messages ? code : null
  }

  // The courses in the menu. Taking out the open one opens another.
  async setActive(active: string[]) {
    const open = this.state?.lang
    await this.save({ active })
    if (this.state && this.state.lang !== open) {
      this.show(this.state.lang, this.#cache.get(this.state.lang) ?? null)
      this.words = null
      await this.loadMessages()
    }
  }

  async load() {
    try {
      this.state = await apiJson<State>('/api/state')
    } catch {}
    return this.state
  }

  async loadMessages(code = this.state?.lang) {
    if (!code) return
    try {
      const m = (await apiJson<{ messages: Message[] }>(`/api/chat?c=${encodeURIComponent(code)}`)).messages
      this.#cache.set(code, m)
      if (this.state?.lang === code) this.show(code, m)
    } catch {}
  }

  // The word list. New words get their English on the server as it's asked for.
  async loadWords() {
    try {
      this.words = (await apiJson<{ words: Word[] }>(`/api/words?c=${this.#c}`)).words
    } catch (e) {
      this.notice = `Couldn't load the words: ${e instanceof Error ? e.message : e}`
    }
  }

  async save(s: { notes?: string; course?: string; key?: string; lang?: string; active?: string[]; remindAt?: string | null }) {
    this.state = await apiJson<State>('/api/settings', { method: 'PUT', body: s })
  }

  async disconnect() {
    this.state = await apiJson<State>('/api/key', { method: 'DELETE' })
  }

  async startOver(code: string) {
    await apiJson(`/api/chat?c=${encodeURIComponent(code)}`, { method: 'DELETE' })
    this.#cache.set(code, [])
    if (this.messagesFor === code || this.state?.lang === code) {
      this.show(code, [])
      this.words = null
    }
  }

  // ---- OpenRouter's sign-in (PKCE). The browser goes to openrouter.ai and
  // comes back to /?code=...; finishConnect() takes it from there.
  async connect() {
    const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)))
    const challenge = b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))))
    // localStorage: an installed app opens openrouter.ai in a browser tab,
    // and the tab that comes back is a different one.
    localStorage.setItem('mundo.or', JSON.stringify({ verifier }))
    location.href = `https://openrouter.ai/auth?callback_url=${encodeURIComponent(`${location.origin}/`)}&code_challenge=${challenge}&code_challenge_method=S256`
  }

  async finishConnect() {
    const q = new URLSearchParams(location.search)
    const saved = JSON.parse(localStorage.getItem('mundo.or') ?? 'null') as { verifier: string } | null
    if (!q.has('code') || !saved) return
    localStorage.removeItem('mundo.or')
    history.replaceState(null, '', '/#/settings/openrouter')
    dispatchEvent(new HashChangeEvent('hashchange'))
    try {
      this.state = await apiJson<State>('/api/connect', { method: 'POST', body: { code: q.get('code'), verifier: saved.verifier } })
      this.notice = null
    } catch (e) {
      this.notice = `Connecting to OpenRouter failed: ${e instanceof Error ? e.message : e}`
    }
  }

  // ---- talking

  // Sends what they wrote; the reply streams into onPiece. Resolves with the
  // two saved messages. The server finishes and saves a reply even when the
  // connection drops, so a broken stream looks for the saved pair first.
  async send(text: string, onPiece: (t: string) => void): Promise<Message[]> {
    this.busy = true
    const code = this.state?.lang ?? ''
    if (this.state) {
      this.state.last = { ...this.state.last, [code]: Date.now() }
      if (same(text, DONE)) this.state.recent = [...(this.state.recent ?? []), { lang: code, at: Date.now(), done: 1 }]
    }
    const before = this.messages?.at(-1)?.seq ?? -1
    try {
      return this.append(code, await this.read(text, onPiece, code))
    } catch (e) {
      if (e instanceof TutorError && e.code !== 'cut') throw e
      const saved = await this.recover(text, before, code)
      if (saved) return this.append(code, saved)
      throw e instanceof TutorError ? e : new TutorError('The connection dropped. Try again.')
    } finally {
      this.busy = false
    }
  }

  // The saved pair joins its course's conversation, whichever is open now.
  private append(code: string, saved: Message[]): Message[] {
    const have = this.#cache.get(code) ?? (this.messagesFor === code ? (this.messages ?? []) : null)
    if (have) {
      const next = [...have, ...saved.filter((m) => !have.some((x) => x.seq === m.seq))]
      this.#cache.set(code, next)
      if (this.messagesFor === code) this.messages = next
    }
    // The tutor closed the session ({{end}}): the menu's check comes at once.
    if (this.state && saved.some((m) => m.role === 'assistant' && closes(m.content)))
      this.state.recent = [...(this.state.recent ?? []), { lang: code, at: Date.now(), done: 1 }]
    return saved
  }

  private async recover(text: string, before: number, code: string): Promise<Message[] | null> {
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 3000))
      const all = await apiJson<{ messages: Message[] }>(`/api/chat?c=${encodeURIComponent(code)}&after=${before}`).catch(() => null)
      if (!all) continue
      const k = all.messages.findIndex((m) => m.role === 'user' && m.content === text)
      if (k >= 0 && all.messages[k + 1]?.role === 'assistant') return all.messages.slice(k, k + 2)
    }
    return null
  }

  private async read(text: string, onPiece: (t: string) => void, code: string): Promise<Message[]> {
    const res = await api(`/api/chat?c=${encodeURIComponent(code)}`, { method: 'POST', body: { text } })
    if (!res.ok || !res.body) throw await failure(res)
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
    let buf = ''
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      buf += value
      let i: number
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const line = buf.slice(0, i)
        buf = buf.slice(i + 2)
        if (!line.startsWith('data: ')) continue
        const ev = JSON.parse(line.slice(6)) as { t?: string; done?: boolean; messages?: Message[]; totalCost?: number; error?: string; code?: string }
        if (ev.t) onPiece(ev.t)
        if (ev.error) throw new TutorError(ev.error, ev.code)
        if (ev.done) {
          if (this.state && typeof ev.totalCost === 'number') this.state.totalCost = ev.totalCost
          return ev.messages ?? []
        }
      }
    }
    throw new TutorError('The reply was cut off.', 'cut')
  }

  // ---- the book

  #english = new Map<string, Promise<string>>()

  // English for a passage of the book, made once on the server.
  english(story: string, n: number): Promise<string> {
    const k = `${story}/${n}`
    let p = this.#english.get(k)
    if (!p) {
      p = apiJson<{ text: string }>(`/api/translate?story=${encodeURIComponent(story)}&n=${n}`).then((r) => r.text)
      this.#english.set(k, p)
      p.catch(() => this.#english.delete(k))
    }
    return p
  }

  // ---- the voice

  #clips = new Map<string, Promise<string>>()
  #audio: HTMLAudioElement | null = null

  // Plays a word or phrase in the course voice. Each is fetched once per
  // session (the server caches it for good).
  async say(text: string) {
    this.#audio?.pause()
    this.playing = text
    try {
      const lang = this.state?.lang ?? ''
      const k = `${lang}|${text}`
      let url = this.#clips.get(k)
      if (!url) {
        url = api(`/api/say?lang=${lang}&t=${encodeURIComponent(text)}`).then(async (r) => {
          if (!r.ok) throw await failure(r)
          return URL.createObjectURL(await r.blob())
        })
        this.#clips.set(k, url)
        url.catch(() => this.#clips.delete(k))
      }
      const audio = new Audio(await url)
      this.#audio = audio
      audio.onended = audio.onerror = () => {
        if (this.#audio === audio) this.playing = null
      }
      await audio.play()
    } catch (e) {
      this.playing = null
      this.notice = `Couldn't play that: ${e instanceof Error ? e.message : e}`
    }
  }
}

const b64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

export const tutor = new Tutor()
