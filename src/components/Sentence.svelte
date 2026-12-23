<script lang="ts">
  // A sentence to tap (src/lib/sentence.ts): pick words, bracket groups of
  // words and label them, split words into parts, or mark the stressed part
  // of words already split. Only the latest reply's
  // tool is live; an older one, or a {{show: ...}}, is drawn as it is.
  import { type Group, type Shown, type Task, encodeBracket, encodePick, shown, splitAt, words } from '../lib/sentence'

  import { tick } from 'svelte'

  let { task, show, live = false, id, onsend }: { task?: Task; show?: string; live?: boolean; id?: string; onsend?: (text: string) => void } = $props()

  // ---- keys: on a computer, → and ← go from one thing to tap to the next
  // (a bar between letters, a word, a syllable, a label, then Next or Send),
  // and Enter taps it. The latest tool takes the cursor once, when the reply
  // is done, and again after Next or a new label list, which redraw it.
  let box = $state<HTMLDivElement>()
  const buttons = () => [...(box?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])]
  async function focusFirst() {
    await tick()
    buttons()[0]?.focus()
  }
  // A group redraws its words, so the cursor goes back to a word by its
  // place in the sentence (or to Send past the last), or to the first label
  // when there are labels to pick.
  async function refocus(word?: number) {
    await tick()
    const chip = box?.querySelector<HTMLButtonElement>('.labels .chip')
    const w = word === undefined ? null : box?.querySelector<HTMLButtonElement>(`[data-w="${word}"]`)
    ;(chip ?? w ?? box?.querySelector<HTMLButtonElement>('.send:not(:disabled)') ?? buttons()[0])?.focus()
  }
  $effect(() => {
    if (!live || !task || !id || focused.has(id)) return
    focused.add(id)
    focusFirst()
  })
  function onkeydown(e: KeyboardEvent) {
    if (!live || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return
    const bs = buttons()
    const i = bs.indexOf(document.activeElement as HTMLButtonElement)
    const next = bs[i < 0 ? 0 : Math.min(bs.length - 1, Math.max(0, i + (e.key === 'ArrowRight' ? 1 : -1)))]
    if (!next) return
    e.preventDefault()
    next.focus()
  }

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
      refocus(i)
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
    if (labels.length <= 1) {
      groups = [...groups, { from, to, label: labels[0] ?? '' }].sort((a, b) => a.from - b.from)
      refocus(to + 1)
    }
    else {
      naming = { from, to, label: '' }
      refocus()
    }
  }
  function label(l: string) {
    if (!naming) return
    const after = naming.to + 1
    groups = [...groups, { ...naming, label: l }].sort((a, b) => a.from - b.from)
    naming = null
    refocus(after)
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

  // ---- split: cuts are the letter positions a word is split before. The
  // learner taps the bar between two letters. Letters do nothing, so a tap
  // that misses a bar changes nothing. With stress in its labels, a second
  // step picks the stressed part.
  const splitWords = $derived(task?.tool === 'split' ? task.text.split(/[\s,]+/).filter(Boolean) : [])
  const wizard = $derived(task?.tool === 'split' && task.labels.some((l) => /stress/i.test(l)))
  let cuts = $state<number[][]>([])
  let step = $state<'split' | 'stress'>('split')
  $effect(() => {
    if (cuts.length !== splitWords.length) cuts = splitWords.map(() => [])
  })
  function cut(w: number, at: number) {
    const c = cuts[w] ?? []
    cuts[w] = c.includes(at) ? c.filter((x) => x !== at) : [...c, at].sort((a, b) => a - b)
  }

  // ---- stress: words already split ({{stress: e|con|o|my}}), or the
  // parts from the split step. One tap marks a part.
  const stressWords = $derived(
    task?.tool === 'stress' ? task.text.split(/\s+/).filter(Boolean).map((w) => w.split('|').filter(Boolean)) : splitWords.map((w, i) => splitAt(w, cuts[i] ?? []))
  )
  let stress = $state<Record<number, number | null>>({})
  const toggleStress = (w: number, p: number) => (stress = { ...stress, [w]: stress[w] === p ? null : p })

  // ---- sending
  const stressing = $derived(task?.tool === 'stress' || (wizard && step === 'stress'))
  const ready = $derived(
    task?.tool === 'bracket' ? groups.length > 0 && !naming : stressing ? Object.values(stress).some((p) => p != null) : true
  )
  function send() {
    if (!task || !onsend) return
    const body =
      task.tool === 'pick'
        ? encodePick(ws, picked)
        : task.tool === 'bracket'
          ? encodeBracket(ws, groups)
          : stressWords.map((ps, i) => ps.map((p, j) => (stress[i] === j ? `^${p}` : p)).join('|')).join(' ')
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
          : stressing
            ? 'Tap the stressed syllable'
            : 'Tap between letters to split (tap again to undo)'
  )
  const shownItems = $derived(show ? shown(show) : [])
  const word = (w: { pre: string; core: string; post: string }) => `${w.pre}${w.core}${w.post}`
</script>

<script lang="ts" module>
  // Tools already given the cursor, so a redraw doesn't take it back.
  const focused = new Set<string>()
</script>

{#snippet readOnly(items: Shown[])}
  {#each items as it, k (k)}
    {#if it.kind === 'group'}
      <span class="group done"><span class="words">{@render readOnly(it.items)}</span>{#if it.label}<span class="label">{it.label}</span>{/if}</span>
    {:else if it.parts}
      <span class="w parts">{it.word.pre}{#each it.parts as p, j (j)}{#if j}<span class="bar">|</span>{/if}<span class:loud={p.stress}>{p.text}</span>{/each}{it.word.post}</span>
    {:else}
      <span class="w">{it.word.pre}<span class:on={it.picked}>{it.word.core}</span>{it.word.post}</span>
    {/if}
  {/each}
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="sentence" class:live bind:this={box} {onkeydown}>
  {#if show}
    <div class="line">{@render readOnly(shownItems)}</div>
  {:else if task && !live}
    {#if task.tool === 'split' || task.tool === 'stress'}
      <!-- Once answered, the tiles stay as they were, still. -->
      <div class="split past">
        {#each task.text.split(task.tool === 'split' ? /[\s,]+/ : /\s+/).filter(Boolean) as w, wi (wi)}
          <span class="sw" class:tight={w.length >= 10}>
            {#each task.tool === 'split' ? [...w] : w.split('|').filter(Boolean) as ch, li (li)}{#if li}<span class="gap"></span>{/if}<span class="letter">{ch}</span>{/each}
          </span>
        {/each}
      </div>
    {:else}
      <div class="line">{#each ws as w, i (i)}<span class="w">{word(w)}</span>{/each}</div>
    {/if}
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
            <span class="words">{#each s.idx as i (i)}<span class="w">{ws[i].pre}<button class="tap" data-w={i} onclick={() => tapBracket(i)}>{ws[i].core}</button>{ws[i].post}</span>{/each}</span>
            {#if s.group.label}<span class="label">{s.group.label}</span>{/if}
          </span>
        {:else}
          {@const i = s.idx[0]}
          <span class="w">{ws[i].pre}<button class="tap" data-w={i} class:start={start === i} onclick={() => tapBracket(i)}>{ws[i].core}</button>{ws[i].post}</span>
        {/if}
      {/each}
    </div>
    {#if naming}
      <div class="labels">
        {#each task.labels as l (l)}<button class="chip" onclick={() => label(l)}>{l}</button>{/each}
        <button class="chip quiet" onclick={() => { const at = naming?.from; naming = null; refocus(at) }}>Cancel</button>
      </div>
    {/if}
  {:else if stressing}
    <p class="hint">{hint}</p>
    <div class="split">
      {#each stressWords as ps, wi (wi)}
        <span class="syls">{#each ps as p, pi (pi)}<button class="syl" class:on={stress[wi] === pi} aria-pressed={stress[wi] === pi} onclick={() => toggleStress(wi, pi)}>{p}</button>{/each}</span>
      {/each}
    </div>
  {:else if task?.tool === 'split'}
    <p class="hint">{hint}</p>
    <div class="split">
      {#each splitWords as w, wi (wi)}
        <span class="sw" class:tight={w.length >= 10}>
          {#each [...w] as ch, li (li)}
            {#if li}<button class="gap" class:cut={cuts[wi]?.includes(li)} aria-label="Split before {ch}" aria-pressed={cuts[wi]?.includes(li)} onclick={() => cut(wi, li)}></button>{/if}
            <span class="letter">{ch}</span>
          {/each}
        </span>
      {/each}
    </div>
  {/if}
  {#if task && live}
    <div class="send-row">
      {#if wizard && step === 'stress'}<button class="back" onclick={() => ((step = 'split'), (stress = {}), focusFirst())}>Back</button>{/if}
      {#if wizard && step === 'split'}
        <button class="send" onclick={() => ((step = 'stress'), focusFirst())}>Next</button>
      {:else}
        <button class="send" disabled={!ready} onclick={send}>Send</button>
      {/if}
    </div>
  {/if}
</div>

<style>
  .sentence { display: flex; flex-direction: column; margin: 0.2em 0 0.7em; }
  .sentence:last-child { margin-bottom: 0; }
  .sentence.live { padding: 10px 12px; border: 1px solid var(--border); border-radius: 12px; background: var(--bg-surface); }
  .hint { margin: 0 0 8px; font-size: 0.8rem; color: var(--text-secondary); }
  .line { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 6px 4px; font-size: 1.05rem; line-height: 1.5; }
  .w { white-space: nowrap; }
  .w.parts { margin-inline-end: 8px; }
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
  /* Each word is a tile of its own: the gaps between letters are as wide
     as a space, so without one a row of words read as a single word. */
  .split { display: flex; flex-wrap: wrap; gap: 10px; }
  .sw { display: inline-flex; align-items: stretch; padding: 0 10px; border-radius: 10px; background: var(--bg-hover); }
  .letter { padding: 8px 0; color: var(--text-primary); font-size: 1.35rem; font-family: ui-monospace, Menlo, Consolas, monospace; user-select: none; }
  .gap { width: 20px; min-height: 44px; padding: 0; border: none; background: none; cursor: pointer; position: relative; }
  .gap::after { content: ''; position: absolute; left: 9px; top: 25%; bottom: 25%; width: 2px; border-radius: 1px; background: color-mix(in srgb, var(--text-secondary) 40%, transparent); }
  .gap.cut::after { width: 3px; left: 8px; top: 4px; bottom: 4px; background: var(--accent); }
  /* Where the keys are, on a computer: a ring, and the bar between letters
     drawn in full. */
  .gap:focus-visible { outline: none; }
  .gap:focus-visible::after { top: 4px; bottom: 4px; background: var(--accent); opacity: 0.55; box-shadow: 0 0 0 3px var(--accent-soft); }
  .gap.cut:focus-visible::after { opacity: 1; }
  .tap:focus-visible, .syl:focus-visible, .chip:focus-visible, .send:focus-visible, .back:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  /* A long word stays on one phone-width line. */
  .past { opacity: 0.6; }
  .past .gap { cursor: default; }
  .tight .letter { font-size: 1.1rem; }
  .tight .gap { width: 13px; }
  .tight .gap::after { left: 6px; }
  .tight .gap.cut::after { left: 5px; }
  .loud { color: var(--accent-text); font-weight: 700; }
  .syls { display: inline-flex; gap: 6px; }
  .syl { min-height: 44px; padding: 8px 12px; border: 1px solid var(--border); border-radius: 9px; background: var(--bg-hover); color: var(--text-primary); font: inherit; font-size: 1.15rem; font-family: ui-monospace, Menlo, Consolas, monospace; cursor: pointer; }
  .syl.on { background: var(--accent); border-color: var(--accent); color: var(--bg-surface); }
  .back { margin-inline-end: auto; padding: 6px 4px; border: none; background: none; color: var(--text-secondary); font: inherit; font-size: 0.9rem; cursor: pointer; }
  .bar { margin: 0 2px; color: var(--accent-text); }
  .send-row { display: flex; justify-content: flex-end; margin-top: 10px; }
  .send { padding: 6px 16px; border: none; border-radius: 999px; background: var(--accent); color: var(--bg-surface); font: inherit; font-size: 0.9rem; font-weight: 500; cursor: pointer; }
  .send:disabled { opacity: 0.4; cursor: default; }
</style>
