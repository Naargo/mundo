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

  let { section, course }: { section?: Section; course?: string } = $props()

  $effect(() => {
    if (account.user) tutor.load()
  })

  const st = $derived(tutor.state)
  const money = (n: number) => (n < 0.01 ? `$${n.toFixed(4)}` : n < 1 ? `$${n.toFixed(3)}` : `$${n.toFixed(2)}`)

  // A course's own page: its notes for the tutor, in the menu or not, and
  // starting it over.
  const c = $derived(st?.courses.find((x) => x.code === course) ?? null)
  const savedNotes = $derived((c && st?.notes[c.code]) || '')
  let notes = $state('')
  let notesFor = ''
  $effect(() => {
    if (c && notesFor !== c.code) {
      notes = savedNotes
      notesFor = c.code
    }
  })
  let saved = $state(false)
  async function saveNotes() {
    if (!c) return
    saved = false
    try {
      await tutor.save({ notes, course: c.code })
      saved = true
    } catch (e) {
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
  // The chat switches as soon as it opens (App.svelte reads #/c/<code>).
  function open(code: string) {
    location.hash = `#/c/${code}`
  }
  // In the menu or not. The last one stays.
  let adding = $state(false)
  async function toggle(code: string) {
    const active = st?.active ?? []
    const next = active.includes(code) ? active.filter((c) => c !== code) : [...active, code]
    if (!next.length) return
    switching = true
    try {
      await tutor.setActive(next)
    } catch (e) {
      alert(e instanceof Error ? e.message : String(e))
    } finally {
      switching = false
    }
  }
  async function add(code: string) {
    adding = false
    await toggle(code)
    open(code)
  }

  async function startOver() {
    if (!c || !confirm(`Start ${c.name} over from the beginning? The tutor forgets the whole conversation and what it noted about you. Your other courses stay as they are.`)) return
    await tutor.startOver(c.code)
    open(c.code)
  }
</script>

{#if !section}
  <SettingsPage title="Settings">
    <ul class="rows">
      <SettingsRow href="#/settings/courses" title="Courses" sub={!account.user ? 'Sign in first' : !st ? '…' : st.active.map((c) => st.courses.find((x) => x.code === c)?.name).filter(Boolean).join(', ')} />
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
{:else if section === 'courses'}
  <SettingsPage title="Courses" back="/settings">
    {#if !account.user}
      <section><p class="hint">Sign in first.</p></section>
    {:else if st}
      <section>
        <p class="hint">Each course has its own conversation and keeps your place. Yours are in the menu.</p>
        <ul class="rows">
          {#each st.courses.filter((x) => st.active.includes(x.code)) as x (x.code)}
            <SettingsRow href="#/settings/course/{x.code}" title={x.name} sub={x.code === st.lang ? 'Open now' : x.kind === 'language' ? 'Language' : 'Subject'} />
          {/each}
        </ul>
      </section>
      {#if st.courses.some((x) => !st.active.includes(x.code))}
        <section>
          {#if adding}
            <h3>Add a course</h3>
            {#each st.courses.filter((x) => !st.active.includes(x.code)) as x (x.code)}
              <div class="setting">
                <span>{x.name}</span>
                <button class="apply-btn" disabled={switching} onclick={() => add(x.code)}>Add</button>
              </div>
            {/each}
          {:else}
            <button class="apply-btn" onclick={() => (adding = true)}>Add a course</button>
          {/if}
        </section>
      {/if}
    {/if}
  </SettingsPage>
{:else if section === 'course'}
  <SettingsPage title={c?.name ?? 'Course'} back="/settings/courses">
    {#if !account.user}
      <section><p class="hint">Sign in first.</p></section>
    {:else if st && c}
      <section>
        <button class="apply-btn" onclick={() => open(c.code)}>Open {c.name}</button>
      </section>
      <section>
        <h3>Your notes for this tutor</h3>
        <p class="hint">Anything about how you want to be taught. They go into its instructions and win over them.</p>
        <textarea class="field" rows="4" bind:value={notes} placeholder={c.kind === 'language' ? 'Slower, please. Less English. I already know the numbers.' : 'Go faster. More of my own reading. I already know the parts of speech.'}></textarea>
        <div class="actions">
          <button class="apply-btn" disabled={notes.trim() === savedNotes} onclick={saveNotes}>Save</button>
          {#if saved && notes.trim() === savedNotes}<span class="hint">Saved</span>{/if}
        </div>
      </section>
      {#if c.translit}
        <section>
          <p class="hint">You can type {c.name} with Latin letters: they turn into Cyrillic as you type (gj for ѓ, kj for ќ, dz for ѕ, dzh for џ, zh for ж, ch for ч, sh for ш). Tap the абв button under the box to turn it off for writing English.</p>
        </section>
      {/if}
      <section>
        <div class="setting">
          <span>In the menu</span>
          <button class="switch" class:on={st.active.includes(c.code)} role="switch" aria-checked={st.active.includes(c.code)} aria-label="{c.name} in the menu" disabled={switching || (st.active.length === 1 && st.active.includes(c.code))} onclick={() => toggle(c.code)}><span></span></button>
        </div>
        <p class="hint gap">Taking it out of the menu keeps your place for when you add it back.</p>
      </section>
      <section>
        <h3>Start over</h3>
        <p class="hint">The tutor forgets the whole {c.name} conversation and starts again from the beginning. Your notes stay.</p>
        <button class="danger-btn" onclick={startOver}>Start {c.name} over</button>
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

  .link { margin-top: 12px; padding: 0; border: none; background: none; font: inherit; color: var(--accent-text); cursor: pointer; }
</style>
