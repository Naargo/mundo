// The languages Mundo teaches. Each brings its map (the course brief we
// wrote for the app, sections 1 and 2), a line about the learner, and the
// voice: a worker of the course app's, bound in wrangler.jsonc.
import portugueseBrief from '../../courses/portuguese/docs/portuguese-brief.md'

export interface Language {
  code: string
  name: string
  voice: string // how the prompt names the voice
  speech: 'SPEECH_PT' // the service binding that says it
  learner: (name: string) => string
  map: string
}

// The brief's sections 1 (what's different) and 2 (the lesson plan); its
// section 3 is house rules for the app's writers.
function sections(brief: string, from: string, to: string) {
  const a = brief.indexOf(from)
  const b = brief.indexOf(to, a + 1)
  return brief.slice(a, b < 0 ? undefined : b).trim()
}

export const LANGUAGES: Record<string, Language> = {
  pt: {
    code: 'pt',
    name: 'European Portuguese',
    voice: 'Portuguese (Portugal)',
    speech: 'SPEECH_PT',
    learner: (name) =>
      `${name} speaks English and is living near Coimbra, in central Portugal, for a few months with their family. They want to follow what people say, get by in shops and cafés, talk to the neighbours, and read. Teach the Portuguese of Portugal, never Brazil's: Brazilian forms creep in easily (você in direct address, estou falando, ônibus, celular), so check yourself.`,
    map: `THE COURSE MAP:\n\n${sections(portugueseBrief, '## 1.', '## 3.')}`,
  },
}
export const DEFAULT_LANG = 'pt'
