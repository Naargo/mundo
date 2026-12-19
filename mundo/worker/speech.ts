// The voice for the [[...]] buttons. Portuguese comes from the course app's
// SpeechApi over a service binding (same voice and cache as the app). The
// Macedonian app was last deployed before SpeechApi existed, and old courses
// stay as they are, so Mundo calls Azure itself, the way kit/src/worker/tts.ts
// does, with the course's voice and its own cache.
import type { Language } from './languages'

export interface Speech {
  say(text: string): Promise<Uint8Array | null>
}
export interface SpeechEnv {
  SPEECH_PT: Fetcher & Speech
  AZURE_SPEECH_KEY?: string
  AZURE_SPEECH_REGION?: string
}

const xml = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!)

async function hash(s: string) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function azure(env: SpeechEnv, voice: string, locale: string, text: string): Promise<Uint8Array | null> {
  if (!env.AZURE_SPEECH_KEY || !env.AZURE_SPEECH_REGION) throw new Error('AZURE_SPEECH_KEY is not set')
  const cache = caches.default
  const key = new Request(`https://tts-cache.internal/mundo/${await hash(`azure|${voice}|${text}`)}`)
  const hit = await cache.match(key)
  if (hit) return new Uint8Array(await hit.arrayBuffer())
  // The same SSML as the course app: a touch slower than normal.
  const ssml = `<speak version="1.0" xml:lang="${locale}"><voice name="${voice}"><prosody rate="-10%">${xml(text)}</prosody></voice></speak>`
  const res = await fetch(`https://${env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': env.AZURE_SPEECH_KEY,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
      'User-Agent': 'mundo',
    },
    body: ssml,
  })
  if (!res.ok) throw new Error(`Azure ${res.status}: ${(await res.text()).slice(0, 200)}`)
  const audio = new Uint8Array(await res.arrayBuffer())
  await cache.put(key, new Response(audio, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=31536000, immutable' } }))
  return audio
}

export function say(env: SpeechEnv, lang: Language, text: string): Promise<Uint8Array | null> {
  const s = lang.speech
  return 'binding' in s ? env[s.binding].say(text) : azure(env, s.azure, s.locale, text)
}
