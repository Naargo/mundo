<script lang="ts">
  // A passage of the book, as a card in the chat: tap a sentence to hear it,
  // open the English underneath.
  import { tutor } from '../lib/tutor.svelte'
  import { bookText, type Part } from '../lib/markdown'

  let { p }: { p: Extract<Part, { kind: 'passage' }> } = $props()

  let open = $state(false)
  let english = $state<string | null>(null)
  let failed = $state<string | null>(null)

  async function toggle() {
    open = !open
    if (!open || english) return
    failed = null
    try {
      english = await tutor.english(p.story, p.n)
    } catch (e) {
      failed = e instanceof Error ? e.message : String(e)
    }
  }
  const plain = (s: string) => s.replace(/\*/g, '')
</script>

<div class="passage">
  <div class="head">
    <span class="title">{p.title}</span>
    <span class="where">{p.en} · {p.n} of {p.of}</span>
  </div>
  {#each p.lines as line, i (i)}
    <p>
      {#each line as s, j (j)}<span class="sent" role="button" tabindex="0" class:playing={tutor.playing === plain(s)} onclick={() => tutor.say(plain(s))} onkeydown={(e) => e.key === 'Enter' && tutor.say(plain(s))}>{@html bookText(s)}</span>{' '}{/each}
    </p>
  {/each}
  <button type="button" class="toggle" onclick={toggle}>{open ? 'Hide English' : 'English'}</button>
  {#if open}
    <div class="english">
      {#if english}
        {#each english.split('\n').filter((l) => l.trim()) as l, i (i)}<p>{l}</p>{/each}
      {:else if failed}
        <p class="failed">{failed}</p>
      {:else}
        <p class="wait">…</p>
      {/if}
    </div>
  {/if}
</div>

<style>
  .passage {
    margin: 4px 0 10px;
    padding: 12px 14px 8px;
    border-radius: 12px;
    background: var(--bg-surface);
    border: 1px solid var(--border);
    border-inline-start: 4px solid var(--accent);
    font-family: var(--font-title, Georgia, serif);
    line-height: 1.6;
  }
  .head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; margin-bottom: 6px; font-family: system-ui, sans-serif; }
  .title { font-weight: 600; color: var(--accent-text); }
  .where { font-size: 0.78rem; color: var(--text-secondary); }
  p { margin: 0 0 0.5em; }
  .sent {
    cursor: pointer;
    border-radius: 3px;
    -webkit-tap-highlight-color: transparent;
  }
  .sent:active, .sent.playing { background: color-mix(in srgb, var(--accent) 18%, transparent); }
  .toggle {
    font-family: system-ui, sans-serif;
    font-size: 0.82rem;
    color: var(--accent-text);
    padding: 4px 0;
  }
  .english {
    margin-top: 4px;
    padding-top: 8px;
    border-top: 1px dashed var(--border);
    font-family: system-ui, sans-serif;
    font-size: 0.92rem;
    color: var(--text-secondary);
  }
  .failed { color: var(--danger); }
</style>
