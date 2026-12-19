// Writes the form index for the Portuguese graph as JSON, for the analysis
// scripts. node --experimental-strip-types scripts/graph/index.mts > index.json
import { concepts } from '../../../courses/portuguese/src/content/concepts.ts'
import { formIndex, withOverlay } from '../../worker/forms.ts'
import { readFileSync } from 'node:fs'

const overlay = JSON.parse(readFileSync(new URL('../../graph/overlay.json', import.meta.url), 'utf8'))
const all = withOverlay(concepts as never, overlay)

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')
const { exact, folded } = formIndex(all, fold)
const nodes = Object.fromEntries((all as typeof concepts).map((c) => [c.id, { kind: c.kind, name: c.name, requires: c.requires, lesson: (c as { lesson?: string }).lesson }]))
console.log(JSON.stringify({ exact: Object.fromEntries(exact), folded: Object.fromEntries(folded), nodes }))
