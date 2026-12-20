<script lang="ts">
  // A sentence to tap (src/lib/sentence.ts): pick words, bracket groups of
  // words and label them, or split words into parts. Only the latest reply's
  // tool is live; an older one, or a {{show: ...}}, is drawn as it is.
  import { type Group, type Shown, type Task, encodeBracket, encodePick, encodeSplit, shown, splitAt, words } from '../lib/sentence'

  let { task, show, live = false, onsend }: { task?: Task; show?: string; live?: boolean; onsend?: (text: string) => void } = $props()

  const ws = $derived(task ? words(task.text) : [])

  // ---- pick
  let picked = $state(new Set<number>())
  function pick(i: number) {
    const next = new Set(picked)
    next.has(i) ? next.delete(i) : next.add(i)
    picked = next
  }

  // ---- bracket
  let groups = $state<Group[]>([])
  let start = $state<number | null>(null)
  let naming = $state<Group | null>(null) // a new group waiting for its label
  const groupAt = (i: number) => groups.find((g) => i >= g.from && i <= g.to)
  function tapBracket(i: number) {
    if (naming) return
    const g = groupAt(i)
    if (g) {
      groups = groups.filter((x) => x !== g)
      return
    }
    if (start === null) {
      start = i
      return
    }
    const from = Math.min(start, i)
    const to = Math.max(start, i)
    start = null
    groups = groups.filter((x) => x.to < from || x.from > to)
    const labels = task?.labels ?? []
    if (labels.length <= 1) groups = [...groups, { from, to, label: labels[0] ?? '' }].sort((a, b) => a.from - b.from)
    else naming = { from, to, label: '' }
  }
  function label(l: string) {
    if (!naming) return
    groups = [...groups, { ...naming, label: l }].sort((a, b) => a.from - b.from)
    naming = null
  }
  // The words in order, each alone or inside its group.
  const segments = $derived.by(() => {
    const out: Array<{ group?: Group; idx: number[] }> = []
    for (let i = 0; i < ws.length; i++) {
      const g = groups.find((g) => g.from === i) ?? (naming && naming.from === i ? naming : undefined)
      if (g) {
        out.push({ group: g, idx: Array.from({ length: g.to - g.from + 1 }, (_, k) => g.from + k) })
        i = g.to
      } else out.push({ idx: [i] })
    }
    return out
  })

  // ---- split: cuts are the letter positions a word is split before
  const splitWords = $derived(task?.tool === 'split' ? task.text.split(/[\s,]+/).filter(Boolean) : [])
  const stressing = $derived(task?.labels.some((l) => /stress/i.test(l)) ?? false)
  let cuts = $state<number[][]>([])
  let stress = $state<Array<number | null>>([])
  $effect(() => {
    if (cuts.length !== splitWords.length) {
      cuts = splitWords.map(() => [])
      stress = splitWords.map(() => null)
    }
  })
  function cut(w: number, at: number) {
    const c = cuts[w] ?? []
    cuts[w] = c.includes(at) ? c.filter((x) => x !== at) : [...c, at].sort((a, b) => a - b)
    stress[w] = null
  }
  // Which part of the word a letter is in.
  const partOf = (w: number, letter: number) => (cuts[w] ?? []).filter((c) => c <= letter).length
  function tapLetter(w: number, letter: number) {
    if (!stressing) return
    const p = partOf(w, letter)
    stress[w] = stress[w] === p ? null : p
  }

  // ---- sending
  const ready = $derived(
    task?.tool === 'pick' ? true : task?.tool === 'bracket' ? groups.length > 0 && !naming : cuts.some((c) => c.length) || stress.some((s) => s !== null)
  )
  function send() {
    if (!task || !onsend) return
    const body =
      task.tool === 'pick'
        ? encodePick(ws, picked)
        : task.tool === 'bracket'
          ? encodeBracket(ws, groups)
          : splitWords.map((w, i) => encodeSplit(w, cuts[i] ?? [], stress[i] ?? null)).join(' ')
    onsend(`{{show: ${body}}}`)
  }

  const hint = $derived(
    !task
      ? ''
      : task.tool === 'pick'
        ? `Tap the ${task.labels.join(' and ') || 'words'}`
        : task.tool === 'bracket'
          ? naming
            ? 'What is it?'
            : start !== null
              ? 'Now tap the last word of the group'
              : `Tap the first word of a group, then the last${groups.length ? ' (tap a group to undo)' : ''}`
          : `Tap between letters to split${stressing ? ', then tap the stressed syllable' : ''}`
  )
  const shownItems = $derived(show ? shown(show) : [])
  const word = (w: { pre: string; core: string; post: string }) => `${w.pre}${w.core}${w.post}`
</script>

{#snippet readOnly(items: Shown[])}
  {#each items as it, k (k)}
    {#if it.kind === 'group'}
      <span class="group done"><span class="words">{@render readOnly(it.items)}</span>{#if it.label}<span class="label">{it.label}</span>{/if}</span>
    {:else if it.parts}
      <span class="w">{it.word.pre}{#each it.parts as p, j (j)}{#if j}<span class="bar">|</span>{/if}<span class:loud={p.stress}>{p.text}</span>{/each}{it.word.post}</span>
    {:else}
      <span class="w">{it.word.pre}<span class:on={it.picked}>{it.word.core}</span>{it.word.post}</span>
    {/if}
  {/each}
{/snippet}

<div class="sentence" class:live>
  {#if show}
    <div class="line">{@render readOnly(shownItems)}</div>
  {:else if task && !live}
    <div class="line">{#if task.tool === 'split'}{task.text}{:else}{#each ws as w, i (i)}<span class="w">{word(w)}</span>{/each}{/if}</div>
  {:else if task?.tool === 'pick'}
    <p class="hint">{hint}</p>
    <div class="line">
      {#each ws as w, i (i)}
        <span class="w">{w.pre}<button class="tap" class:on={picked.has(i)} aria-pressed={picked.has(i)} onclick={() => pick(i)}>{w.core}</button>{w.post}</span>
      {/each}
    </div>
  {:else if task?.tool === 'bracket'}
    <p class="hint">{hint}</p>
    <div class="line">
      {#each segments as s, k (k)}
        {#if s.group}
          <span class="group" class:naming={s.group === naming}>
            <span class="words">{#each s.idx as i (i)}<span class="w">{ws[i].pre}<button class="tap" onclick={() => tapBracket(i)}>{ws[i].core}</button>{ws[i].post}</span>{/each}</span>
            {#if s.group.label}<span class="label">{s.group.label}</span>{/if}
          </span>
        {:else}
          {@const i = s.idx[0]}
          <span class="w">{ws[i].pre}<button class="tap" class:start={start === i} onclick={() => tapBracket(i)}>{ws[i].core}</button>{ws[i].post}</span>
        {/if}
      {/each}
    </div>
    {#if naming}
      <div class="labels">
        {#each task.labels as l (l)}<button class="chip" onclick={() => label(l)}>{l}</button>{/each}
        <button class="chip quiet" onclick={() => (naming = null)}>Cancel</button>
      </div>
    {/if}
  {:else if task?.tool === 'split'}
    <p class="hint">{hint}</p>
    <div class="split">
      {#each splitWords as w, wi (wi)}
        <span class="sw">
          {#each [...w] as ch, li (li)}
            {#if li}<button class="gap" class:cut={cuts[wi]?.includes(li)} aria-label="Split before {ch}" onclick={() => cut(wi, li)}></button>{/if}
            <button class="letter" class:loud={stress[wi] === partOf(wi, li)} tabindex={stressing ? 0 : -1} onclick={() => tapLetter(wi, li)}>{ch}</button>
          {/each}
        </span>
      {/each}
    </div>
    {#if splitWords.some((_, i) => (cuts[i] ?? []).length)}
      <p class="preview">{splitWords.map((w, i) => splitAt(w, cuts[i] ?? []).join(' | ')).join(' · ')}</p>
    {/if}
  {/if}
  {#if task && live}
    <div class="send-row"><button class="send" disabled={!ready} onclick={send}>Send</button></div>
  {/if}
</div>

<style>
  .sentence { display: flex; flex-direction: column; margin: 0.2em 0 0.7em; }
  .sentence:last-child { margin-bottom: 0; }
  .sentence.live { padding: 10px 12px; border: 1px solid var(--border); border-radius: 12px; background: var(--bg-surface); }
  .hint { margin: 0 0 8px; font-size: 0.8rem; color: var(--text-secondary); }
  .line { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 6px 4px; font-size: 1.05rem; line-height: 1.5; }
  .w { white-space: nowrap; }
  .tap { padding: 2px 5px; border: 1px solid transparent; border-radius: 6px; background: var(--bg-hover); color: var(--text-primary); font: inherit; cursor: pointer; }
  .tap.on, .on { background: var(--accent); color: var(--bg-surface); border-radius: 5px; padding: 0 4px; }
  .tap.start { border-color: var(--accent); }
  .group { display: inline-flex; flex-direction: column; align-items: center; padding: 2px 4px 1px; border: 1.5px solid var(--accent); border-radius: 8px; }
  .group .words { display: flex; flex-wrap: wrap; gap: 4px; }
  .group.naming { border-style: dashed; }
  .label { font-size: 0.72rem; color: var(--accent-text); line-height: 1.3; }
  .labels { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
  .chip { padding: 5px 12px; border: 1px solid var(--accent); border-radius: 999px; background: none; color: var(--accent-text); font: inherit; font-size: 0.9rem; cursor: pointer; }
  .chip.quiet { border-color: var(--border); color: var(--text-secondary); }
  .split { display: flex; flex-wrap: wrap; gap: 10px 18px; }
  .sw { display: inline-flex; align-items: stretch; }
  .letter { padding: 4px 1px; border: none; background: none; color: var(--text-primary); font: inherit; font-size: 1.3rem; font-family: ui-monospace, Menlo, Consolas, monospace; cursor: default; }
  .letter.loud, .loud { color: var(--accent-text); font-weight: 700; }
  .gap { width: 14px; padding: 0; border: none; background: none; cursor: pointer; position: relative; }
  .gap::after { content: ''; position: absolute; left: 6px; top: 20%; bottom: 20%; width: 2px; border-radius: 1px; background: var(--border); opacity: 0.5; }
  .gap.cut::after { background: var(--accent); opacity: 1; top: 0; bottom: 0; }
  .bar { margin: 0 2px; color: var(--accent-text); }
  .preview { margin: 8px 0 0; font-size: 0.85rem; color: var(--text-secondary); }
  .send-row { display: flex; justify-content: flex-end; margin-top: 10px; }
  .send { padding: 6px 16px; border: none; border-radius: 999px; background: var(--accent); color: var(--bg-surface); font: inherit; font-size: 0.9rem; font-weight: 500; cursor: pointer; }
  .send:disabled { opacity: 0.4; cursor: default; }
</style>
