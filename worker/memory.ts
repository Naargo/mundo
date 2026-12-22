// How well a learner holds an idea, from its evidence. The model is the one
// spaced repetition uses (Ebbinghaus's curve, as SuperMemo and FSRS fit
// it), kept small: each idea has a stability S, about how many days until
// they're likely to lose it, and the chance they recall it t days after
// they last used it is exp(-t / S). The first time they build an idea,
// S is a day. Each later right use on another day multiplies S, and by more
// the closer they were to forgetting (a use just before the edge teaches
// the most); a use the same day changes nothing. A mistake halves S.
// Echoes don't count: saying the tutor's words back isn't recall.
//
// Nothing is stored: S is worked out from the evidence whenever the map is
// read, so the numbers here can change without losing data.

export const DAY = 86400_000
const START = 1 // days, after the first build
const GAIN = 2 // how much a use at the edge of forgetting adds: S × (1 + GAIN × (1 - recall))
export const REACH = 2 // the ideas that need this one open once S reaches it: in practice, built on two separate days
export const TARGET = 0.85 // below this chance of recall an idea is due
export const SOLID = 21 // days of stability that count as solid

export interface Use {
  kind: string // built, wrong, echo, shown, claim
  at: number // ms
}

export interface Memory {
  stability: number // days; 0 until they've built it
  recall: number // chance they'd recall it now, 0 to 1
}

export function memory(uses: Use[], now: number): Memory {
  let s = 0
  let last = 0
  for (const u of [...uses].sort((a, b) => a.at - b.at)) {
    if (u.kind === 'built') {
      if (!s) s = START
      else {
        const gap = (u.at - last) / DAY
        if (gap >= 0.5) s *= 1 + GAIN * (1 - Math.exp(-gap / s))
      }
      last = u.at
    } else if (u.kind === 'wrong' && s) {
      s = Math.max(START, s / 2)
      last = u.at
    }
  }
  return { stability: s, recall: s ? Math.exp(-(now - last) / DAY / s) : 0 }
}
