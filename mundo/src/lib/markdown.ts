// The little markdown the tutor writes: paragraphs, lists, headings,
// **bold**, *italic*, `code`, [links](https://...), > quotes, and [[words]]
// to hear, which become buttons that play them. Everything is escaped first;
// only these come back as markup, and only http(s) links. Adapted from Slow
// Reader's lib/markdown.ts.
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const SPEAKER = '<svg class="ear" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>'

function inline(s: string): string {
  // The words to hear come out first, so emphasis inside them can't break the button.
  const says: string[] = []
  s = s.replace(/\[\[([^\[\]\n]{1,300})\]\]/g, (_, t: string) => {
    says.push(t.trim())
    return `\u0000${says.length - 1}\u0000`
  })
  let h = esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/__([^_]+)__/g, '<b>$1</b>')
    .replace(/(^|[^*\w])\*([^*\n]+)\*/g, '$1<i>$2</i>')
    .replace(/(^|[^_\w])_([^_\n]+)_(?!\w)/g, '$1<i>$2</i>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
  h = h.replace(/\u0000(\d+)\u0000/g, (_, i: string) => {
    const t = esc(says[Number(i)].replace(/\*/g, ''))
    return `<button type="button" class="say" data-say="${t}">${t}${SPEAKER}</button>`
  })
  return h
}

export function markdown(src: string): string {
  const out: string[] = []
  let list: { tag: 'ul' | 'ol'; items: string[] } | null = null
  let para: string[] = []
  const flushPara = () => {
    if (para.length) out.push(`<p>${para.map(inline).join('<br>')}</p>`)
    para = []
  }
  const flushList = () => {
    if (list) out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${list.tag}>`)
    list = null
  }
  for (const raw of src.replace(/\r/g, '').split('\n')) {
    const line = raw.trimEnd()
    const ul = line.match(/^\s*[-*•]\s+(.*)$/)
    const ol = line.match(/^\s*\d+[.)]\s+(.*)$/)
    const h = line.match(/^#{1,6}\s+(.*)$/)
    const q = line.match(/^>\s?(.*)$/)
    if (!line.trim()) {
      flushPara()
      flushList()
    } else if (ul || ol) {
      flushPara()
      const tag = ul ? 'ul' : 'ol'
      if (list && list.tag !== tag) flushList()
      list ??= { tag, items: [] }
      list.items.push((ul ?? ol)![1])
    } else if (h) {
      flushPara()
      flushList()
      out.push(`<p class="h">${inline(h[1])}</p>`)
    } else if (q) {
      flushPara()
      flushList()
      out.push(`<blockquote>${inline(q[1])}</blockquote>`)
    } else {
      flushList()
      para.push(line)
    }
  }
  flushPara()
  flushList()
  return out.join('')
}
