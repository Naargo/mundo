// The form index: every form the concept graph lists, mapped back
// to the cells it belongs to. A cell is a word crossed with the grammar
// concept that unlocks the form (comer x past-er-ir: comi, comeste...), or a
// function word on its own. "comemos" is two cells (present and past), so a
// form maps to a list.

export interface Cell {
  concept: string // the word or function-word concept id
  key: string // the grammar concept id, or "base" ("word" for function words)
}

export interface Node {
  id: string
  kind: string
  name: string
  requires: string[]
  words?: string[]
  forms?: Record<string, string[]>
  pos?: string
  topic?: string
}

// Mundo's overlay (graph/overlay.json): words for grammar concepts that are
// word lists (the articles, the pronouns), and nodes the course lacks.
export interface Overlay {
  words: Record<string, string[]>
  nodes: Node[]
}

export function withOverlay(concepts: Node[], overlay: Overlay): Node[] {
  const out = concepts.map((c) => (overlay.words[c.id] ? { ...c, words: [...(c.words ?? []), ...overlay.words[c.id]] } : c))
  return [...out, ...overlay.nodes]
}

// `fold` is the language's: what a phone keyboard drops (worker/languages.ts).
// `spelled` maps a folded form back to how the graph writes it (terrivel to
// terrível), for the judge.
export function formIndex(concepts: Node[], fold: (s: string) => string): { exact: Map<string, Cell[]>; folded: Map<string, Cell[]>; spelled: Map<string, string> } {
  const exact = new Map<string, Cell[]>()
  const folded = new Map<string, Cell[]>()
  const spelled = new Map<string, string>()
  const add = (form: string, cell: Cell) => {
    const f = form.toLowerCase()
    if (!spelled.has(fold(f)) || spelled.get(fold(f)) === fold(f)) spelled.set(fold(f), f)
    for (const [map, k] of [[exact, f], [folded, fold(f)]] as const) {
      const list = map.get(k) ?? []
      if (!list.some((c) => c.concept === cell.concept && c.key === cell.key)) list.push(cell)
      map.set(k, list)
    }
  }
  for (const c of concepts) {
    if (c.words) for (const w of c.words ?? []) add(w, { concept: c.id, key: 'word' })
    if (c.kind === 'word') for (const [key, forms] of Object.entries(c.forms ?? {})) for (const f of Array.isArray(forms) ? forms : [forms]) add(f, { concept: c.id, key })
  }
  return { exact, folded, spelled }
}
