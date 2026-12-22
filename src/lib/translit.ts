// Latin letters typed into Cyrillic as you go, for languages with a
// translit spec (worker/languages.ts). Ported from the course kit's
// kit/src/app/check.ts: a run of Latin letters converts as soon as it
// can't grow into a longer pattern (g might become gj, so it waits), and
// everything converts on send.
export interface Translit {
  multi: Array<[string, string]>
  single: Record<string, string>
}

export function translit(spec: Translit) {
  const pending = new Set<string>()
  for (const [pat] of spec.multi) for (let i = 1; i < pat.length; i++) pending.add(pat.slice(0, i))
  const matchCase = (out: string, src: string) => (src === src.toUpperCase() && /[a-z]/i.test(src) ? out.charAt(0).toUpperCase() + out.slice(1) : out)
  function run(s: string, final: boolean) {
    let out = ''
    let i = 0
    while (i < s.length) {
      const low = s.slice(i).toLowerCase()
      const multi = spec.multi.find(([p]) => low.startsWith(p))
      if (multi) {
        out += matchCase(multi[1], s[i])
        i += multi[0].length
        continue
      }
      if (!final && pending.has(low)) {
        out += s.slice(i)
        break
      }
      const one = spec.single[s[i].toLowerCase()]
      out += one ? matchCase(one, s[i]) : s[i]
      i++
    }
    return out
  }
  return {
    // While typing: the run at the end may still be growing.
    live: (v: string) => v.replace(/[a-zA-Z]+/g, (r, at: number) => run(r, at + r.length !== v.length)),
    final: (v: string) => v.replace(/[a-zA-Z]+/g, (r) => run(r, true)),
  }
}
