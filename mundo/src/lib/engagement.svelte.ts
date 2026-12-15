// Time spent actually using the app: a minute counts while they type, tap
// or scroll, and only while the app is on screen. Half an hour of that in
// one sitting (no break of half an hour or more) shows the spacing note once,
// ever.
const KEY = 'mundo.sitting' // { seconds, last } of the current sitting
const SHOWN = 'mundo.spacingNote'
const TICK = 15_000
const IDLE = 60_000 // no input for a minute: not counting
const BREAK = 30 * 60_000 // a pause this long starts a new sitting
export const SITTING_LIMIT = 30 * 60 // seconds

class Engagement {
  note = $state(false)
  #lastInput = 0

  start() {
    if (localStorage.getItem(SHOWN)) return
    const input = () => (this.#lastInput = Date.now())
    for (const e of ['keydown', 'pointerdown', 'wheel', 'touchmove']) addEventListener(e, input, { passive: true, capture: true })
    setInterval(() => this.#tick(), TICK)
  }

  #tick() {
    const now = Date.now()
    if (document.hidden || now - this.#lastInput > IDLE || this.note) return
    let s = { seconds: 0, last: 0 }
    try {
      s = { ...s, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
    } catch {}
    if (now - s.last > BREAK) s.seconds = 0
    s.seconds += TICK / 1000
    s.last = now
    localStorage.setItem(KEY, JSON.stringify(s))
    if (s.seconds >= SITTING_LIMIT && !localStorage.getItem(SHOWN)) {
      localStorage.setItem(SHOWN, String(now))
      this.note = true
    }
  }
}

export const engagement = new Engagement()
