// The briefs as the worker imports them, so the replay can find each one in
// its subject's map and swap it.
import enWords from '../../subjects/en-words/brief.md'
import enSentences from '../../subjects/en-sentences/brief.md'
import math from '../../subjects/math/brief.md'
export default { 'en-words': enWords, 'en-sentences': enSentences, math } as Record<string, string>
