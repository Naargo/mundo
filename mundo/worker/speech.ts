// The voice for the [[...]] buttons: Azure, called directly with each
// course's voice and settings (kit/src/worker/tts.ts), so the course apps
// don't have to be running or redeployed. One key (AZURE_SPEECH_KEY) works
// for every voice in its region. Each clip is made once and cached.
import type { Language } from './languages'

export interface SpeechEnv {
  AZURE_SPEECH_KEY?: string
  AZURE_SPEECH_REGION?: string
}

// A short pause before each clip, as in the course apps: a phone cuts off
// the start of a short word otherwise (the c of casa).
const LEAD_MS = 300

const xml = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!)

async function hash(s: string) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function say(env: SpeechEnv, lang: Language, text: string): Promise<Uint8Array> {
  if (!env.AZURE_SPEECH_KEY || !env.AZURE_SPEECH_REGION) throw new Error('AZURE_SPEECH_KEY is not set')
  const { voice, locale } = lang.speech
  const cache = caches.default
  const key = new Request(`https://tts-cache.internal/mundo/${await hash(`azure|${voice}|lead${LEAD_MS}|${text}`)}`)
  const hit = await cache.match(key)
  if (hit) return new Uint8Array(await hit.arrayBuffer())
  // The same SSML as the course apps: a touch slower than normal.
  const ssml = `<speak version="1.0" xml:lang="${locale}"><voice name="${voice}"><break time="${LEAD_MS}ms"/><prosody rate="-10%">${xml(text)}</prosody></voice></speak>`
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
