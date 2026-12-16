// The models and OpenRouter calls, on the learner's own key. Adapted from
// Slow Reader's worker/companion.ts (finereli/slowreader), which found the
// gotchas noted below.

// in/out/cached: dollars per million tokens (OpenRouter's prices), for
// estimates only. What's charged is what OpenRouter reports per call.
export const MODELS: Record<string, { label: string; id: string; in: number; out: number; cached: number }> = {
  sonnet: { label: 'Sonnet 5.5', id: 'anthropic/claude-sonnet-5.5', in: 2, out: 10, cached: 0.1 },
  haiku: { label: 'Haiku 5.5', id: 'anthropic/claude-haiku-5.5', in: 0.1, out: 0.5, cached: 0.01 },
  opus: { label: 'Opus 5.5', id: 'anthropic/claude-opus-5.5', in: 4, out: 20, cached: 0.2 },
}
export const DEFAULT_MODEL = 'sonnet'
export const WORKHORSE = 'anthropic/claude-haiku-5.5' // summaries
const API = 'https://openrouter.ai/api/v1/chat/completions'

export class ModelError extends Error {
  constructor(
    message: string,
    public code: 'key' | 'credits' | 'model' | 'network'
  ) {
    super(message)
  }
}

export async function call(key: string, body: Record<string, unknown>): Promise<Response> {
  let res: Response
  try {
    res = await fetch(API, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://mundo.finereli.com',
        'X-Title': 'Mundo',
      },
      body: JSON.stringify({ ...body, usage: { include: true } }),
    })
  } catch {
    throw new ModelError("Couldn't reach OpenRouter.", 'network')
  }
  if (res.ok) return res
  let message = `OpenRouter said ${res.status}`
  try {
    const e = (await res.json()) as { error?: { message?: string } }
    if (e.error?.message) message = e.error.message
  } catch {}
  const lower = message.toLowerCase()
  if (res.status === 401 || lower.includes('no auth') || lower.includes('user not found')) throw new ModelError('OpenRouter turned down the key.', 'key')
  if (res.status === 402 || lower.includes('credit')) throw new ModelError('Your OpenRouter account is out of credits.', 'credits')
  throw new ModelError(message, 'model')
}

// One reply, whole, for summaries. Haiku 5.5 thinks by default and can spend
// the whole allowance on it, so thinking is off, and an empty or cut reply
// gets one more try with three times the room.
export async function complete(key: string, model: string, system: string, user: string, maxTokens: number, think = false): Promise<{ text: string; cost: number }> {
  let cost = 0
  let text = ''
  for (const limit of think ? [maxTokens * 4] : [maxTokens, maxTokens * 3]) {
    const res = await call(key, {
      model,
      max_tokens: limit,
      // Opus won't run without thinking; a little is enough for a check.
      reasoning: think ? { effort: 'low' } : { enabled: false },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    })
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string }; finish_reason?: string }>; usage?: { cost?: number } }
    cost += data.usage?.cost ?? 0
    text = (data.choices?.[0]?.message?.content ?? '').trim()
    if (text && data.choices?.[0]?.finish_reason !== 'length') break
  }
  return { text, cost }
}

type Chunk = {
  choices?: Array<{ delta?: { content?: string } }>
  usage?: { cost?: number; prompt_tokens?: number; completion_tokens?: number; prompt_tokens_details?: { cached_tokens?: number } }
  error?: { message?: string }
}

export interface Usage {
  cost: number
  in: number
  out: number
  cached: number
}

// A streamed reply: each piece goes to onPiece; resolves with the whole text
// and what it cost.
export async function stream(key: string, request: Record<string, unknown>, onPiece: (t: string) => void): Promise<{ text: string; usage: Usage }> {
  const res = await call(key, { ...request, stream: true })
  const usage: Usage = { cost: 0, in: 0, out: 0, cached: 0 }
  let text = ''
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader()
  let buf = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buf += value
    let nl: number
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).trim()
      buf = buf.slice(nl + 1)
      if (!line.startsWith('data:')) continue
      const data = line.slice(5).trim()
      if (data === '[DONE]') continue
      let j: Chunk
      try {
        j = JSON.parse(data)
      } catch {
        continue
      }
      if (j.error) throw new ModelError(j.error.message ?? 'The model stopped with an error.', 'model')
      const piece = j.choices?.[0]?.delta?.content
      if (piece) {
        text += piece
        onPiece(piece)
      }
      if (j.usage?.cost) usage.cost += j.usage.cost
      if (j.usage?.prompt_tokens) {
        usage.in += j.usage.prompt_tokens
        usage.out += j.usage.completion_tokens ?? 0
        usage.cached += j.usage.prompt_tokens_details?.cached_tokens ?? 0
      }
    }
  }
  return { text: text.trim(), usage }
}
