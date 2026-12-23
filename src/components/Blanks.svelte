<script lang="ts">
  // {{blanks: I ___ this music. | It was an ___ concert.}}: sentences with a
  // box for each ___, so the learner types only the missing words. Send
  // posts the same marker with their words in stars (I *enjoy* this music.),
  // and their bubble draws it again (`answer`). Only the latest reply's
  // boxes take typing; an older one shows its sentences with empty gaps.
  // No autocorrect: in a spelling lesson it would answer for them. For
  // Macedonian, `typing` turns Latin letters into Cyrillic, as in the box.
  let { body, live = false, answer = false, onsend, typing = null }: { body: string; live?: boolean; answer?: boolean; onsend?: (text: string) => void; typing?: { live: (v: string) => string; final: (v: string) => string } | null } = $props()

  type Bit = { text: string } | { gap: number } | { said: string }
  const lines = $derived(
    body.split('|').map((l) => l.trim()).filter(Boolean)
  )
  const bits = $derived.by(() => {
    let n = 0
    return lines.map((l) =>
      l.split(/(_{3,}|\*[^*]+\*)/).filter(Boolean).map((s): Bit =>
        /^_{3,}$/.test(s) ? { gap: n++ } : answer && /^\*[^*]+\*$/.test(s) ? { said: s.slice(1, -1) } : { text: s }
      )
    )
  })
  const count = $derived(bits.flat().filter((b) => 'gap' in b).length)
  let words = $state<string[]>([])
  let boxes: HTMLInputElement[] = $state([])
  const ready = $derived(count > 0 && Array.from({ length: count }, (_, i) => words[i]?.trim()).every(Boolean))

  function submit() {
    if (!ready || !onsend) return
    const filled = bits.map((l) => l.map((b) => ('gap' in b ? `*${(typing ? typing.final(words[b.gap]) : words[b.gap]).trim()}*` : 'said' in b ? `*${b.said}*` : b.text)).join(''))
    onsend(`{{blanks: ${filled.join(' | ')}}}`)
  }
  function key(e: KeyboardEvent, i: number) {
    if (e.key !== 'Enter') return
    e.preventDefault()
    if (i + 1 < count) boxes[i + 1]?.focus()
    else submit()
  }
</script>

<div class="blanks">
  {#each bits as line, li (li)}
    <p>{#each line as b, k (k)}{#if 'text' in b}{b.text}{:else if 'said' in b}<span class="said">{b.said}</span>{:else if live}<input bind:this={boxes[b.gap]} value={words[b.gap] ?? ''} oninput={(e) => (words[b.gap] = e.currentTarget.value = typing ? typing.live(e.currentTarget.value) : e.currentTarget.value)} size={Math.max(4, (words[b.gap] ?? '').length + 1)} onkeydown={(e) => key(e, b.gap)} autocomplete="off" autocapitalize="off" spellcheck="false" {...{ autocorrect: 'off' }} aria-label="Blank {b.gap + 1}" />{:else}<span class="gap"></span>{/if}{/each}</p>
  {/each}
  {#if live}<div class="send-row"><button class="send" disabled={!ready} onclick={submit}>Send</button></div>{/if}
</div>

<style>
  .blanks { margin: 0.2em 0 0.7em; }
  .blanks:last-child { margin-bottom: 0; }
  p { margin: 0 0 6px; line-height: 2; }
  input {
    font: inherit; padding: 1px 6px; margin: 0 2px; min-width: 3em;
    border: none; border-bottom: 2px solid var(--accent); border-radius: 4px 4px 0 0;
    background: var(--bg-hover); color: var(--text-primary); outline: none;
  }
  input:focus { background: var(--accent-soft); }
  .gap { display: inline-block; width: 3.5em; border-bottom: 2px solid var(--text-secondary); margin: 0 2px; opacity: 0.6; vertical-align: -2px; }
  .said { padding: 1px 6px; border-radius: 4px; background: var(--bg-hover); font-weight: 600; }
  .send-row { display: flex; justify-content: flex-end; margin-top: 4px; }
  .send { padding: 6px 16px; border: none; border-radius: 999px; background: var(--accent); color: var(--bg-surface); font: inherit; font-size: 0.9rem; font-weight: 500; cursor: pointer; }
  .send:disabled { opacity: 0.4; cursor: default; }
</style>
