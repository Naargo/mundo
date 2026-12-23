// {{fill: I ___ your patience. | I have great ___ for your patience.}}:
// sentences with blanks the learner types into, one sentence per part.
// Their answer comes back as the same marker with what they typed in stars
// ({{fill: I *admire* your patience. | ...}}), and a blank they left stays ___.

export type FillPiece = { text: string } | { blank: number; answer?: string }

// The sentences, each a run of text and blanks numbered across all of them.
// In an answer (`answered`), *word* is what they typed in a blank.
export function parseFill(body: string, answered = false): FillPiece[][] {
  let n = 0
  const gap = answered ? /\*([^*]*)\*|_{3,}/g : /_{3,}/g
  return body
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const out: FillPiece[] = []
      let last = 0
      for (const m of s.matchAll(gap)) {
        if (m.index! > last) out.push({ text: s.slice(last, m.index) })
        out.push({ blank: n++, answer: m[1] })
        last = m.index! + m[0].length
      }
      if (last < s.length) out.push({ text: s.slice(last) })
      return out
    })
}

export const blanks = (body: string) => parseFill(body).flat().filter((p) => 'blank' in p).length

// The message line: the tutor's sentences with their answers in stars.
export function encodeFill(body: string, answers: string[]): string {
  const lines = parseFill(body).map((s) =>
    s.map((p) => ('text' in p ? p.text : answers[p.blank]?.trim() ? `*${answers[p.blank].trim().replace(/[*|}]/g, '')}*` : '___')).join(''),
  )
  return `{{fill: ${lines.join(' | ')}}}`
}

// What they've typed in the latest reply's blanks, waiting to go with
// their message.
class Fills {
  cur = $state<{ id: string; body: string; answers: string[] } | null>(null)

  set(id: string, body: string, i: number, v: string) {
    if (this.cur?.id !== id) this.cur = { id, body, answers: [] }
    this.cur.answers[i] = v
  }

  on(id: string): string[] {
    return this.cur?.id === id ? this.cur.answers : []
  }

  any(): boolean {
    return !!this.cur?.answers.some((a) => a?.trim())
  }

  text(): string {
    return this.any() ? encodeFill(this.cur!.body, this.cur!.answers) : ''
  }

  clear() {
    this.cur = null
  }
}

export const fills = new Fills()
