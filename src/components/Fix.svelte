<script lang="ts">
  // What the learner wrote, with the letters they got wrong highlighted
  // (lib/fix.ts). Pointing at one, or tapping it on a phone, shows why
  // under the sentence. A tap keeps it open; another tap closes it.
  import { parseFix } from '../lib/fix'

  let { body }: { body: string } = $props()
  const pieces = $derived(parseFix(body))
  let hovered = $state<number | null>(null)
  let pinned = $state<number | null>(null)
  const open = $derived(hovered ?? pinned)
  const why = (i: number | null) => {
    const p = i === null ? null : pieces[i]
    return p && 'wrong' in p ? p.why : ''
  }
</script>

<div class="fix">
  <!-- One line, so no space creeps in between a word and its wrong letters. -->
  <p class="line">{#each pieces as p, i (i)}{#if 'text' in p}{p.text}{:else}<button type="button" class="err" class:gap={!p.wrong} class:on={open === i} aria-label={p.wrong ? `${p.wrong}: why it's wrong` : 'something is missing here'} aria-expanded={open === i} onpointerenter={(e) => e.pointerType === 'mouse' && (hovered = i)} onpointerleave={() => (hovered = null)} onclick={() => (pinned = pinned === i ? null : i)}>{p.wrong || '\u2038'}</button>{/if}{/each}</p>
  {#if open !== null && why(open)}<p class="why">{why(open)}</p>{/if}
</div>

<style>
  .fix { margin: 0.2em 0 0.7em; padding: 8px 12px; border: 1px solid var(--border); border-radius: 12px; background: var(--bg-surface); }
  .fix:last-child { margin-bottom: 0; }
  .line { margin: 0; font-size: 1.05rem; line-height: 1.6; white-space: pre-wrap; }
  /* The wrong letters only, in red, so the rest reads as what they got right. */
  .err { display: inline; margin: 0; padding: 0 1px; border: none; border-radius: 3px; background: color-mix(in srgb, var(--danger) 16%, transparent); color: var(--danger); font: inherit; font-weight: 600; text-decoration: underline dotted; text-underline-offset: 3px; cursor: help; }
  :global(.dark) .err { --danger: #f87171; }
  .err.on { background: var(--danger); color: var(--bg-surface); text-decoration: none; }
  .err.gap { padding: 0 2px; text-decoration: none; }
  .why { margin: 6px 0 0; padding-top: 6px; border-top: 1px solid var(--border); font-size: 0.9rem; color: var(--text-secondary); }
</style>
