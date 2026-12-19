<script lang="ts">
  // Every word and phrase the tutor gave the learner to hear, in the order
  // it first came up, by day, with English. Tap one to hear it again.
  import { tutor, type Word } from '../lib/tutor.svelte'

  let query = $state('')
  $effect(() => {
    tutor.loadWords()
  })

  const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const shown = $derived.by(() => {
    const q = plain(query.trim())
    const all = tutor.words ?? []
    return q ? all.filter((w) => plain(w.text).includes(q) || plain(w.en ?? '').includes(q)) : all
  })
  const day = (ms: number) => new Date(ms).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })
  const newDay = (list: Word[], i: number) => i === 0 || day(list[i].created_at) !== day(list[i - 1].created_at)
</script>

<div class="words">
  {#if tutor.words === null}
    <p class="hint">…</p>
  {:else if !tutor.words.length}
    <p class="hint">The words your tutor gives you to hear will collect here, in the order you meet them.</p>
  {:else}
    <input class="search" type="search" bind:value={query} placeholder="Find a word, in {tutor.language?.name ?? 'the language'} or English" autocomplete="off" spellcheck="false" />
    {#each shown as w, i (w.text)}
      {#if newDay(shown, i)}<h3>{day(w.created_at)}</h3>{/if}
      <button class="word" class:playing={tutor.playing === w.text} onclick={() => tutor.say(w.text)}>
        <span class="pt">{w.text}</span>
        <span class="en">{w.en ?? ''}</span>
      </button>
    {/each}
    {#if !shown.length}<p class="hint">Nothing matches.</p>{/if}
  {/if}
</div>

<style>
  .words { max-width: 720px; margin: 0 auto; padding: 12px 14px 40px; }
  .hint { color: var(--text-secondary); text-align: center; line-height: 1.5; padding: 30px 10px; }
  .search {
    width: 100%;
    box-sizing: border-box;
    padding: 9px 14px;
    border-radius: 20px;
    border: 1px solid var(--border);
    background: var(--bg-surface);
    color: var(--text-primary);
    font-size: 16px;
    margin-bottom: 4px;
  }
  h3 { font-size: 0.78rem; font-weight: 500; color: var(--text-secondary); margin: 18px 0 4px; }
  .word {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    padding: 9px 4px;
    border-bottom: 1px solid var(--border);
    text-align: start;
  }
  .pt { color: #1f8a4c; font-weight: 500; }
  :global(.dark) .pt { color: #5fd08f; }
  .en { color: var(--text-secondary); font-size: 0.9rem; text-align: end; }
  .word:active, .word.playing { background: color-mix(in srgb, #1f8a4c 12%, transparent); }
</style>
