<script lang="ts">
  // Sentences with blanks to type into (lib/fill.svelte.ts). On the latest
  // reply the cursor goes to the first blank, Enter goes to the next one, and
  // from the last one back to the box, where they answer anything else the
  // tutor asked and send it all together. In their own bubble, `answered`,
  // the blanks show what they typed.
  import { fills, parseFill } from '../lib/fill.svelte'

  let { body, live = false, id, answered = false, ondone }: { body: string; live?: boolean; id?: string; answered?: boolean; ondone?: () => void } = $props()
  const lines = $derived(parseFill(body, answered))
  const typing = $derived(live && !!id && !answered)
  const total = $derived(lines.flat().filter((p) => 'blank' in p).length)
  let inputs: HTMLInputElement[] = $state([])

  // Into the first blank once, when the reply is done and it's theirs to fill.
  $effect(() => {
    if (!typing || !id || focused.has(id)) return
    focused.add(id)
    inputs[0]?.focus({ preventScroll: false })
  })

  function onkeydown(e: KeyboardEvent, i: number) {
    if (e.key !== 'Enter' || e.isComposing) return
    e.preventDefault()
    if (inputs[i + 1]) inputs[i + 1].focus()
    else ondone?.()
  }
  const width = (v: string | undefined) => `${Math.max(4, (v ?? '').length + 1)}ch`
</script>

<script lang="ts" module>
  // Blanks already given the cursor, so a redraw doesn't take it back.
  const focused = new Set<string>()
</script>

<div class="fill" class:live={typing}>
  {#each lines as line, l (l)}
    <p class="line">{#each line as p, k (k)}{#if 'text' in p}{p.text}{:else if typing}<input
          bind:this={inputs[p.blank]}
          class="blank"
          style:width={width(fills.on(id!)[p.blank])}
          value={fills.on(id!)[p.blank] ?? ''}
          oninput={(e) => fills.set(id!, body, p.blank, e.currentTarget.value)}
          onkeydown={(e) => onkeydown(e, p.blank)}
          enterkeyhint={p.blank + 1 < total ? 'next' : 'done'}
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          aria-label="Blank {p.blank + 1}"
        />{:else if p.answer}<span class="filled">{p.answer}</span>{:else}<span class="empty">___</span>{/if}{/each}</p>
  {/each}
</div>

<style>
  .fill { display: flex; flex-direction: column; gap: 6px; margin: 0.2em 0 0.7em; }
  .fill:last-child { margin-bottom: 0; }
  .fill.live { padding: 10px 12px; border: 1px solid var(--border); border-radius: 12px; background: var(--bg-surface); }
  .line { margin: 0; font-size: 1.05rem; line-height: 1.7; }
  .blank { min-width: 4ch; margin: 0 2px; padding: 0 4px; border: none; border-bottom: 2px solid var(--accent); border-radius: 0; background: var(--bg-hover); color: var(--text-primary); font: inherit; outline: none; }
  .blank:focus { background: var(--accent-soft); }
  .filled { padding: 0 3px; border-bottom: 2px solid var(--accent); font-weight: 600; }
  .empty { color: var(--text-secondary); }
</style>
