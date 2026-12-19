<script lang="ts">
  import { push } from '../lib/push'
  import { reminder, refreshPush } from '../lib/reminder.svelte'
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
  const money = (n: number) => (n < 0.01 ? `$${n.toFixed(4)}` : n < 1 ? `$${n.toFixed(3)}` : `$${n.toFixed(2)}`)

  let notes = $state('')
  let loaded = false
  $effect(() => {
    if (st && !loaded) {
      notes = st.notes
      loaded = true
    }
  })
  let saved = $state('')
  async function save(what: 'notes') {
    saved = ''
    try {
      await tutor.save({ notes })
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

  // The daily reminder: push on this device (shared with the banner), and the
  // time, kept on the server.
  const pushState = $derived(reminder.push)
  let pushBusy = $state(false)
  let testNote = $state('')
  $effect(() => {
    refreshPush()
  })
  async function setPush(on: boolean) {
    pushBusy = true
    testNote = ''
    try {
      reminder.push = on ? await push.enablePush() : await push.disablePush()
    } catch (e) {
      alert(e instanceof Error ? e.message : String(e))
      refreshPush()
    } finally {
      pushBusy = false
    }
  }
  async function sendTest() {
    testNote = 'Sending…'
    try {
      const r = await push.testPush()
      testNote = r.sent ? 'Sent. It should arrive in a moment.' : "It didn't reach this device. Try turning the reminder off and on."
    } catch (e) {
      testNote = e instanceof Error ? e.message : String(e)
    }
  }

  let switching = $state(false)
  async function setLang(code: string) {
    switching = true
    try {
      await tutor.setLang(code)
      location.hash = '#/'
    } catch (e) {
      alert(e instanceof Error ? e.message : String(e))
    } finally {
      switching = false
    }
  }

  async function startOver() {
    if (!confirm(`Start over from the beginning? The tutor forgets the whole ${tutor.language?.name ?? ''} conversation.`)) return
    await tutor.startOver()
    location.hash = '#/'
  }
</script>

{#if !section}
  <SettingsPage title="Settings">
    <ul class="rows">
      <SettingsRow href="#/settings/language" title="Language" sub={!account.user ? 'Sign in first' : !st ? '…' : (tutor.language?.name ?? '')} />
      <SettingsRow href="#/settings/tutor" title="Tutor" sub={!account.user ? 'Sign in first' : !st ? '…' : st.notes ? 'With your notes' : 'No notes yet'} />
      <SettingsRow
        href="#/settings/reminder"
        title="Daily reminder"
        sub={!account.user ? 'Sign in first' : !st || !pushState ? '…' : pushState === 'on' ? `At ${st.remindAt ?? '18:30'}` : 'Off'}
      />
      <SettingsRow
        href="#/settings/openrouter"
        title="OpenRouter"
        sub={!account.user ? 'Sign in first' : !st ? '…' : st.connected ? `Connected · ${money(st.totalCost)} spent` : 'Not connected'}
      />
      <SettingsRow href="#/settings/account" title="Account" sub={account.user ? account.user.email : 'Signed out'} />
    </ul>
  </SettingsPage>
{:else if section === 'language'}
  <SettingsPage title="Language" back="/settings">
    {#if !account.user}
      <section><p class="hint">Sign in first.</p></section>
    {:else if st}
      <section>
        <p class="hint">Each language has its own conversation, and switching keeps the other one where you left it.</p>
        {#each st.langs as l (l.code)}
          <button class="setting choice-row" role="radio" aria-checked={l.code === st.lang} disabled={switching} onclick={() => setLang(l.code)}>
            <span>{l.name}</span>
            {#if l.code === st.lang}<span class="tick" aria-hidden="true">✓</span>{/if}
          </button>
        {/each}
        {#if tutor.language?.translit}
          <p class="hint gap">You can type {tutor.language.name} with Latin letters: they turn into Cyrillic as you type (gj for ѓ, kj for ќ, dz for ѕ, dzh for џ, zh for ж, ch for ч, sh for ш). Tap the абв button under the box to turn it off for writing English.</p>
        {/if}
      </section>
    {/if}
  </SettingsPage>
{:else if section === 'tutor'}
  <SettingsPage title="Tutor" back="/settings">
    {#if !account.user}
      <section><p class="hint">Sign in first.</p></section>
    {:else if st}
      <section>
        <h3>Your notes for the tutor</h3>
        <p class="hint">Anything about how you want to be taught. They go into its instructions and win over them.</p>
        <textarea class="field" rows="4" bind:value={notes} placeholder="Slower, please. Less English. I already know the numbers."></textarea>
        <div class="actions">
          <button class="apply-btn" disabled={notes === st.notes} onclick={() => save('notes')}>Save</button>
          {#if saved === 'notes' && notes === st.notes}<span class="hint">Saved</span>{/if}
        </div>
      </section>

      <section>
        <h3>Start over</h3>
        <p class="hint">The tutor forgets the whole {tutor.language?.name} conversation and starts again from the beginning.</p>
        <button class="danger-btn" onclick={startOver}>Start over</button>
      </section>
    {/if}
  </SettingsPage>
{:else if section === 'reminder'}
  <SettingsPage title="Daily reminder" back="/settings">
    {#if !account.user}
      <section><p class="hint">Sign in first.</p></section>
    {:else if st}
      <section>
        <p class="hint">Once a day, on days you haven't practiced yet, a notification with something you've learned lately.</p>
        {#if pushState === 'on' || pushState === 'off'}
          <div class="setting">
            <span>Remind me on this phone</span>
            <button class="switch" class:on={pushState === 'on'} role="switch" aria-checked={pushState === 'on'} aria-label="Remind me on this phone" disabled={pushBusy} onclick={() => setPush(pushState !== 'on')}><span></span></button>
          </div>
          {#if pushState === 'on'}
            <label class="setting">
              <span>Time</span>
              <input type="time" value={st.remindAt ?? '18:30'} onchange={(e) => tutor.save({ remindAt: e.currentTarget.value || null })} />
            </label>
            <button class="link" onclick={sendTest}>Send me one now</button>
            {#if testNote}<p class="hint">{testNote}</p>{/if}
          {/if}
        {:else if pushState === 'needs-install'}
          <p class="hint">On an iPhone, add Mundo to your Home Screen first (Share, then Add to Home Screen), and turn it on from there.</p>
        {:else if pushState === 'denied'}
          <p class="hint">Notifications are blocked for Mundo in your browser's settings. Allow them there, then come back.</p>
        {:else if pushState === 'unsupported'}
          <p class="hint">This browser can't show notifications.</p>
        {/if}
      </section>
    {/if}
  </SettingsPage>
{:else if section === 'openrouter'}
  <SettingsPage title="OpenRouter" back="/settings">
    {#if !account.user}
      <section><p class="hint">Sign in first.</p></section>
    {:else if st}
      <section>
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
  textarea.field { width: 100%; box-sizing: border-box; font: inherit; font-size: 16px; resize: vertical; }
  .actions { display: flex; align-items: center; gap: 10px; margin-top: 8px; }
  .key { display: flex; gap: 8px; align-items: center; margin-bottom: 8px; }
  .key .field { flex: 1; min-width: 0; font-size: 16px; }
  .gap { margin-top: 12px; }
  .setting { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 48px; border-bottom: 1px solid var(--border); color: var(--text-primary); }
  .setting input { font: inherit; font-size: 16px; padding: 5px 8px; border-radius: 8px; border: 1px solid var(--border); background: var(--bg-surface); color: var(--text-primary); }
  .switch { position: relative; width: 46px; height: 28px; flex: none; padding: 0; border: none; border-radius: 14px; background: var(--border); cursor: pointer; transition: background 0.15s; }
  .switch span { position: absolute; top: 3px; left: 3px; width: 22px; height: 22px; border-radius: 50%; background: #fff; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25); transition: transform 0.15s; }
  .switch.on { background: var(--accent); }
  .switch.on span { transform: translateX(18px); }
  .switch:disabled { opacity: 0.6; }
  .choice-row { width: 100%; padding: 0; border: none; border-bottom: 1px solid var(--border); background: none; font: inherit; text-align: start; cursor: pointer; }
  .tick { color: var(--accent-text); }
  .link { margin-top: 12px; padding: 0; border: none; background: none; font: inherit; color: var(--accent-text); cursor: pointer; }
</style>
