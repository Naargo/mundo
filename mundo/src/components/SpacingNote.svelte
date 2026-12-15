<script lang="ts">
  // Shown once, ever, after half an hour of real use in one sitting
  // (lib/engagement.svelte.ts). A card under the top bar like the kit's
  // InstallBanner, not a modal: it says its piece and goes.
  import { fly } from 'svelte/transition'
  import { cubicOut } from 'svelte/easing'
  import { engagement } from '../lib/engagement.svelte'

  $effect(() => engagement.start())
</script>

{#if engagement.note}
  <div class="note" role="status" in:fly={{ y: -90, duration: 450, easing: cubicOut }} out:fly={{ y: -50, duration: 200 }}>
    <p><b>Half an hour in.</b> That's about as much as you can take in at one sitting. A lot of learning happens after you stop, especially overnight, so a little every day will get you further than a lot at once.</p>
    <button class="ok" onclick={() => (engagement.note = false)}>Got it</button>
  </div>
{/if}

<style>
  .note {
    position: fixed;
    top: calc(var(--safe-top) + var(--topbar-h) + 10px);
    left: 12px;
    right: 12px;
    max-width: 520px;
    margin: 0 auto;
    z-index: 30;
    padding: 14px 16px 10px;
    border-radius: 14px;
    background: var(--bg-surface);
    border: 1px solid var(--accent);
    box-shadow: 0 8px 28px rgb(0 0 0 / 0.3);
  }
  p { margin: 0 0 8px; line-height: 1.5; color: var(--text-primary); }
  .ok { display: block; margin-inline-start: auto; padding: 6px 14px; border-radius: 999px; color: var(--accent-text); font-weight: 500; }
</style>
