// Replays a learner's conversation in a subject with different briefs, to
// see what each tutor would have said at the turns that went wrong. It
// builds the tutor's real request (subjectPrompt, reminder), without the
// <map> notes and timestamps, and reads the replies side by side.
//
// Bundle, then run (OR_KEY is an OpenRouter key):
//   npx esbuild scripts/replay/replay.mts --bundle --platform=node --format=esm \
//     --outfile=/tmp/replay.mjs --loader:.css=empty --loader:.md=text
//   OR_KEY=... node /tmp/replay.mjs <course> <messages.json> <out.txt> <seq,seq> <name=brief.md | name=- ...>
// messages.json is `wrangler d1 execute mundo-db --remote --json --command
// "select seq, role, content from messages where user_sub = '...' and lang = '...' order by seq"`.
// Each seq is a learner's message; the replay answers it. name=- runs with no brief.
import { SUBJECTS } from '../../worker/subjects'
import { subjectPrompt, reminder } from '../../worker/prompt'
import { readFileSync, writeFileSync } from 'node:fs'
import briefs from './briefs'

const [code, file, outFile, seqs, ...versions] = process.argv.slice(2)
const s = SUBJECTS[code]
const current = briefs[code].trim()
if (!s || !s.map.includes(current)) throw new Error(`no subject ${code}, or its brief isn't in the map`)
const variants = Object.fromEntries(
  versions.map((v) => {
    const [name, path] = v.split('=')
    return [name, path === '-' ? s.map.replace(current + '\n\n', '') : s.map.replace(current, readFileSync(path, 'utf8').trim())]
  })
)
variants.current = s.map
const msgs = JSON.parse(readFileSync(file, 'utf8'))[0].results as Array<{ seq: number; role: string; content: string }>
const ats = seqs.split(',').map(Number)
const results: Record<string, string> = {}
const jobs: Promise<void>[] = []
for (const at of ats) {
  const turns: Array<{ role: string; content: string }> = []
  for (const m of msgs.filter((m) => m.seq <= at)) {
    const content = m.role === 'user' ? `<message>\n${m.content}\n</message>` : m.content
    const last = turns.at(-1)
    if (last && last.role === m.role) last.content += '\n\n' + content
    else turns.push({ role: m.role, content })
  }
  turns.at(-1)!.content += '\n\n' + reminder(s, '')
  for (const [name, map] of Object.entries(variants)) {
    jobs.push(
      fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.OR_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'anthropic/claude-sonnet-5.6', max_tokens: 2000, messages: [{ role: 'system', content: subjectPrompt({ ...s, map }, 'the learner', '') }, ...turns] }),
      })
        .then((r) => r.json())
        .then((d: any) => void (results[`${at} ${name}`] = d.choices?.[0]?.message?.content ?? JSON.stringify(d).slice(0, 300)))
    )
  }
}
await Promise.all(jobs)
const out: string[] = []
for (const at of ats) {
  out.push(`\n=== After ${at}: ${msgs.find((m) => m.seq === at)?.content.replace(/\n/g, ' / ')}\n`)
  const actual = msgs.find((m) => m.seq === at + 1)
  if (actual) out.push(`--- What the tutor said:\n${actual.content}\n`)
  for (const name of Object.keys(variants)) out.push(`--- ${name}:\n${results[`${at} ${name}`]}\n`)
}
writeFileSync(outFile, out.join('\n'))
