// {{fix: Ond[a | onda is "a wave": for "where" it's onde] fica a casa de banho}}:
// what the learner wrote, with the letters they got wrong in square
// brackets and why after a bar. An empty pair, [ | ...], marks a spot where
// something is missing. Drawn by Fix.svelte: the mistakes are highlighted,
// and hovering or tapping one shows why.

export type FixPiece = { text: string } | { wrong: string; why: string }

export function parseFix(body: string): FixPiece[] {
  const out: FixPiece[] = []
  let last = 0
  for (const m of body.matchAll(/\[([^\[\]|]*)(?:\|([^\[\]]*))?\]/g)) {
    if (m.index! > last) out.push({ text: body.slice(last, m.index) })
    out.push({ wrong: m[1].trim() === '' ? '' : m[1], why: (m[2] ?? '').trim() })
    last = m.index! + m[0].length
  }
  if (last < body.length) out.push({ text: body.slice(last) })
  return out
}
