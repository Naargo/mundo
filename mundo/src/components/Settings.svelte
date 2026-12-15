<script lang="ts">
  // Settings in the kit's multi-pane shape: an index whose rows say the
  // current state, and a page per section.
  import SettingsPage from '$shared/ui/SettingsPage.svelte'
  import SettingsRow from '$shared/ui/SettingsRow.svelte'
  import { account, login } from '../lib/account.svelte'
  import { tutor } from '../lib/tutor.svelte'
  import type { Section } from '../lib/router.svelte'

  let { section }: { section?: Section } = $props()

  $effect(() => {
    if (account.user) tutor.load()
  })

  const st = $derived(tutor.state)
  const current = $derived(st?.models.find((m) => m.key === st.model))
  const money = (n: number) => (n < 0.01 ? `$${n.toFixed(4)}` : n < 1 ? `$${n.toFixed(3)}` : `$${n.toFixed(2)}`)

  // Ideas for a focus; anything they write works.
  const FOCI = [
    'The grocery store: finding things, asking, paying',
    'The café and the bakery',
    'Talking with the neighbours',
    'A Menina do Mar, by Sophia de Mello Breyner Andresen (to read it in Portuguese)',
    'As Aventuras de Pinóquio (to read it in Portuguese)',
    'Sherlock Holmes stories in Portuguese',
  ]

  let focus = $state('')
  let notes = $state('')
  let loaded = false
  $effect(() => {
    if (st && !loaded) {
      focus = st.focus
      notes = st.notes
      loaded = true
    }
  })
  let saved = $state('')
  async function save(what: 'focus' | 'notes') {
    saved = ''
    try {
      await tutor.save(what === 'focus' ? { focus } : { notes })
      saved = what
    } catch (e) {
      saved = ''
      alert(e instanceof Error ? e.message : String(e))
    }
  }

  let keyDraft = $state('')
  let keyMessage = $state('')
  async function saveKey() {
    keyMessage = ''
    try {
      await tutor.save({ key: keyDraft })
      keyDraft = ''
    } catch (e) {
      keyMessage = e instanceof Error ? e.message : String(e)
    }
  }

  async function startOver() {
    if (!confirm('Start over from the beginning? The tutor forgets the whole conversation.')) return
    await tutor.startOver()
    location.hash = '#/'
  }
</script>

{#if !section}
  <SettingsPage title="Settings">
    <ul class="rows">
      <SettingsRow
        href="#/settings/tutor"
        title="Tutor"
        sub={!account.user ? 'Sign in first' : !st ? '…' : st.connected ? `${current?.label ?? ''}${st.focus ? ` · ${st.focus.split(/[:(,]/)[0].trim()}` : ''} · ${money(st.totalCost)} spent` : 'Not connected'}
      />
      <SettingsRow href="#/settings/account" title="Account" sub={account.user ? account.user.email : 'Signed out'} />
    </ul>
  </SettingsPage>
{:else if section === 'tutor'}
  <SettingsPage title="Tutor" back="/settings">
    {#if !account.user}
      <section><p class="hint">Sign in first.</p></section>
    {:else if st}
      <section>
        <h3>Focus</h3>
        <p class="hint">What the lessons should be about: a place you need the language for, or a book you want to read. The tutor picks its words and situations from it.</p>
        <textarea class="field" rows="2" bind:value={focus} placeholder="Nothing in particular"></textarea>
        <div class="chips">
          {#each FOCI as f (f)}
            <button class="chip" class:on={focus === f} onclick={() => (focus = f)}>{f.split(/[:(,]/)[0].trim()}</button>
          {/each}
        </div>
        <div class="actions">
          <button class="apply-btn" disabled={focus === st.focus} onclick={() => save('focus')}>Save</button>
          {#if focus}<button class="quiet-btn neutral" onclick={() => (focus = '')}>Clear</button>{/if}
          {#if saved === 'focus' && focus === st.focus}<span class="hint">Saved</span>{/if}
        </div>
      </section>

      <section>
        <h3>Model</h3>
        <div class="models" role="radiogroup" aria-label="Model">
          {#each st.models as m (m.key)}
            <button class="model" class:on={m.key === st.model} role="radio" aria-checked={m.key === st.model} onclick={() => tutor.save({ model: m.key })}>
              <span class="name">{m.label}</span>
              <span class="what">${m.in} in, ${m.out} out per million tokens</span>
            </button>
          {/each}
        </div>
      </section>

      <section>
        <h3>Your notes for the tutor</h3>
        <p class="hint">Anything about how you want to be taught. They go into its instructions and win over them.</p>
        <textarea class="field" rows="4" bind:value={notes} placeholder="Slower, please. Use more Portuguese. I already know the numbers."></textarea>
        <div class="actions">
          <button class="apply-btn" disabled={notes === st.notes} onclick={() => save('notes')}>Save</button>
          {#if saved === 'notes' && notes === st.notes}<span class="hint">Saved</span>{/if}
        </div>
      </section>

      <section>
        <h3>OpenRouter</h3>
        {#if st.connected}
          <p class="hint">Connected. {money(st.totalCost)} spent so far.</p>
          <button class="quiet-btn neutral" onclick={() => tutor.disconnect()}>Disconnect</button>
        {:else}
          <p class="hint">The tutor runs on your own OpenRouter account: you pay OpenRouter for what you use.</p>
          <button class="apply-btn" onclick={() => tutor.connect()}>Connect OpenRouter</button>
          <p class="hint gap">Or paste a key from openrouter.ai/settings/keys:</p>
          <div class="key">
            <input class="field" type="password" bind:value={keyDraft} placeholder="sk-or-…" autocomplete="off" spellcheck="false" />
            <button class="apply-btn" disabled={!keyDraft.trim()} onclick={saveKey}>Save</button>
          </div>
          {#if keyMessage}<p class="hint">{keyMessage}</p>{/if}
        {/if}
        {#if tutor.notice}<p class="hint warn">{tutor.notice}</p>{/if}
      </section>

      <section>
        <h3>Start over</h3>
        <p class="hint">The tutor forgets the whole conversation and starts again from the beginning.</p>
        <button class="danger-btn" onclick={startOver}>Start over</button>
      </section>
    {/if}
  </SettingsPage>
{:else if section === 'account'}
  <SettingsPage title="Account" back="/settings">
    <section>
      {#if account.user}
        <p class="hint">Signed in as {account.user.email}.</p>
        <button class="quiet-btn neutral" onclick={() => login.signOut()}>Sign out</button>
      {:else}
        <button class="apply-btn" onclick={() => login.signIn()}>Sign in</button>
      {/if}
    </section>
  </SettingsPage>
{/if}

<style>
  .models { display: flex; flex-direction: column; gap: 8px; }
  .model {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 3px;
    text-align: start;
    padding: 12px 14px;
    border: 1px solid var(--border);
    border-radius: 14px;
    background: var(--bg-raised);
  }
  .model.on { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
  .name { font-size: 0.98rem; font-weight: 500; color: var(--text-primary); }
  .model.on .name { color: var(--accent-text); }
  .what { font-size: 0.8rem; color: var(--text-secondary); }
  textarea.field { width: 100%; box-sizing: border-box; font: inherit; font-size: 16px; resize: vertical; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0; }
  .chip { padding: 5px 11px; border-radius: 999px; border: 1px solid var(--border); background: var(--bg-raised); font-size: 0.85rem; color: var(--text-secondary); }
  .chip.on { border-color: var(--accent); color: var(--accent-text); }
  .actions { display: flex; align-items: center; gap: 10px; margin-top: 8px; }
  .key { display: flex; gap: 8px; align-items: center; margin-bottom: 8px; }
  .key .field { flex: 1; min-width: 0; font-size: 16px; }
  .gap { margin-top: 12px; }
</style>
