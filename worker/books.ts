// The books the tutor can read with a learner, cut into passages of a few
// sentences (books/*.json, made from Project Gutenberg texts with their
// spelling modernized). The tutor shows a passage by writing a marker, and
// the server puts the text in, so it's never misquoted:
//   {{read story-id}}     the story from where they left off (or its start)
//   {{read story-id 5}}   passage 5 of it
//   {{next}}              the next passage of the story they're reading
// The text goes into the saved reply as a <passage> block, which the app
// shows as a card and the model sees in the history.
import contos from '../books/contos.json'

export interface Story {
  id: string
  title: string
  en: string
  passages: string[]
}
export interface Book {
  id: string
  title: string
  en: string
  by: string
  note: string
  stories: Story[]
}

export const BOOKS: Record<string, Book> = { contos }
export const BOOK = BOOKS.contos // the one book for now

export function story(id: string): Story | undefined {
  return BOOK.stories.find((s) => s.id === id)
}

// For the system prompt: what there is to read.
export function menu(): string {
  return `${BOOK.title} (${BOOK.en}), ${BOOK.by}. ${BOOK.note}\n${BOOK.stories.map((s) => `- ${s.id}: ${s.title} (${s.en}), ${s.passages.length} passages`).join('\n')}`
}

export function passageBlock(s: Story, n: number): string {
  return `\n\n<passage book="${BOOK.id}" story="${s.id}" n="${n + 1}" of="${s.passages.length}" title="${s.title}" en="${s.en}">\n${s.passages[n]}\n</passage>\n\n`
}

export interface Mark {
  story: string
  next: number
  updated_at: number
}

// One reply's reading: the learner's bookmarks, moved as the tutor shows
// passages, and saved once the reply is.
export class Reader {
  marks: Map<string, number>
  current: string | null
  changed = new Set<string>()

  constructor(rows: Mark[]) {
    this.marks = new Map(rows.map((r) => [r.story, r.next]))
    const latest = [...rows].sort((a, b) => b.updated_at - a.updated_at)[0]
    this.current = latest?.story ?? null
  }

  // The text a marker stands for; anything that isn't ours stays as it is.
  resolve(marker: string): string {
    const m = marker.match(/^\{\{\s*(read|next)\b\s*([\w-]*)\s*(\d*)\s*\}\}$/)
    if (!m) return marker
    const [, verb, id, num] = m
    const s = verb === 'read' ? story(id) : this.current ? story(this.current) : undefined
    if (!s) return ''
    let n = verb === 'read' && num ? Number(num) - 1 : (this.marks.get(s.id) ?? 0)
    if (verb === 'read' && !num && n >= s.passages.length) n = 0 // finished: start again
    if (n < 0 || n >= s.passages.length) return ''
    this.marks.set(s.id, n + 1)
    this.current = s.id
    this.changed.add(s.id)
    return passageBlock(s, n)
  }

  // For the reminder after their message: what {{next}} would show.
  state(): string {
    const s = this.current ? story(this.current) : undefined
    if (!s) return ''
    const n = this.marks.get(s.id) ?? 0
    if (n >= s.passages.length) return `<reading story="${s.id}" title="${s.title}" en="${s.en}">They've finished it.</reading>`
    return `<reading story="${s.id}" title="${s.title}" en="${s.en}" next="${n + 1} of ${s.passages.length}">\n${s.passages[n]}\n</reading>`
  }
}

// Markers arrive split across stream pieces. This holds back anything that
// might be the start of one until it's whole, and swaps it for its text.
export function markerStream(resolve: (marker: string) => string, emit: (text: string) => void) {
  let held = ''
  const push = (piece: string) => {
    held += piece
    for (;;) {
      const i = held.indexOf('{{')
      if (i < 0) {
        const keep = held.endsWith('{') ? 1 : 0
        if (held.length > keep) emit(held.slice(0, held.length - keep))
        held = held.slice(held.length - keep)
        return
      }
      if (i > 0) emit(held.slice(0, i))
      held = held.slice(i)
      const j = held.indexOf('}}')
      if (j < 0) {
        if (held.length > 500) (emit(held), (held = '')) // not a marker after all
        return
      }
      emit(resolve(held.slice(0, j + 2)))
      held = held.slice(j + 2)
    }
  }
  const end = () => {
    if (held) emit(held)
    held = ''
  }
  return { push, end }
}
