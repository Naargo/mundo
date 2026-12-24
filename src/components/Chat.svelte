<script lang="ts">
  // The lesson: one long conversation with the tutor. Words in [[...]] come
  // as buttons that play them; the send path follows reference/chat.md in the
  // pwa kit (optimistic insert, never eat a message, Enter by pointer type).
  import { tick } from 'svelte'
  import { account, login } from '../lib/account.svelte'
  import { tutor } from '../lib/tutor.svelte'
  import { closes, loadMath, mine, parts, withMath } from '../lib/markdown'
  import Passage from './Passage.svelte'
  import Sentence from './Sentence.svelte'
  import NumberLine from './NumberLine.svelte'
  import Graph from './Graph.svelte'
  import Blanks from './Blanks.svelte'
  import { same } from '../lib/widgets'
  import { picked } from '../lib/picked.svelte'
  import AutoTextarea from '$shared/ui/AutoTextarea.svelte'
  import MathBox from './MathBox.svelte'
  import { translit } from '../lib/translit'

  let draft = $state(localStorage.getItem('mundo.draft') ?? '')
  let pending = $state<{ mine: string; reply: string } | null>(null)
  let error = $state<string | null>(null)
  let list = $state<HTMLElement>()
  let sending = false

  const touch = matchMedia('(hover: none) and (pointer: coarse)').matches

  $effect(() => {
    if (account.user) {
      tutor.load().then(() => tutor.loadMessages())
    }
  })
  $effect(() => {
    localStorage.setItem('mundo.draft', draft)
  })

  const st = $derived(tutor.state)
  const msgs = $derived(tutor.messages ?? [])
  // A conversation opens at its latest message, on first load and on every
  // switch.
  let shownFor = ''
  $effect(() => {
    const code = tutor.messagesFor
    if (code && code !== shownFor) {
      // Spots tapped in one course don't follow them to another.
      if (shownFor) picked.clear()
      shownFor = code
      scrollDown(true)
    }
    if (!code) shownFor = ''
  })

  // Latin letters become Cyrillic as they're typed (Settings > Courses).
  const lang = $derived(tutor.course)
  const typing = $derived(lang?.translit && tutor.typing[lang.code] !== false ? translit(lang.translit) : null)
  let box = $state<HTMLElement>()

  // A course with math writes it in \( \) and \[ \], drawn by KaTeX, which
  // loads only for such a course; until then the messages show the LaTeX.
  // Their box mixes text and math (MathBox), with ∑ to switch.
  const math = $derived(!!lang?.math)
  let mathReady = $state(false)
  let mathOn = $state(false)
  let mbox = $state<MathBox>()
  $effect(() => {
    if (math && !mathReady) loadMath().then(() => (mathReady = true))
  })
  $effect(() => {
    const raw = draft
    if (!typing) return
    const out = typing.live(raw)
    if (out === raw) return
    const ta = box?.querySelector('textarea')
    const pos = ta?.selectionStart ?? raw.length
    const caret = pos >= raw.length ? out.length : typing.final(raw.slice(0, pos)).length
    draft = out
    tick().then(() => ta?.setSelectionRange(caret, caret))
  })

  // Follow the reply as it streams, unless they've scrolled up to read.
  function nearBottom() {
    return !list || list.scrollHeight - list.scrollTop - list.clientHeight < 120
  }
  async function scrollDown(force = false) {
    const follow = force || nearBottom()
    await tick()
    if (follow && list) list.scrollTop = list.scrollHeight
  }

  // When the list gets shorter or taller (the keyboard opening on Android,
  // which resizes the page, or the box growing a line), keep the bottom
  // edge where it was. Measured from the top, the latest messages slid
  // under the box as soon as someone started typing.
  $effect(() => {
    const el = list
    if (!el) return
    // At the bottom, stay there. Scrolled up to read, move by exactly the
    // change in height, from where they last scrolled to (a reply streaming
    // in below doesn't move what they're reading, and the browser may have
    // clamped the position already). A reply growing the content doesn't
    // change the list's own height, so this never fights the streaming.
    let atBottom = true
    let lastTop = el.scrollTop
    let height = el.clientHeight
    const note = () => {
      atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 2
      lastTop = el.scrollTop
    }
    const watch = new ResizeObserver(() => {
      if (el.clientHeight === height) return
      const delta = height - el.clientHeight
      height = el.clientHeight
      el.scrollTop = atBottom ? el.scrollHeight : lastTop + delta
    })
    el.addEventListener('scroll', note, { passive: true })
    watch.observe(el)
    return () => {
      watch.disconnect()
      el.removeEventListener('scroll', note)
    }
  })

  async function send(given?: string) {
    const typed = given ?? (typing ? typing.final(draft.trim()) : draft.trim())
    // Spots tapped on a graph go first, as the graph's marker (lib/picked.svelte.ts).
    const spots = given === undefined ? picked.text() : ''
    const text = [spots, typed].filter(Boolean).join('\n')
    if (!text || sending || tutor.busy) return
    sending = true
    error = null
    const keep = draft
    const keepSpots = picked.cur
    draft = ''
    if (spots) picked.clear()
    pending = { mine: text, reply: '' }
    scrollDown(true)
    try {
      await tutor.send(text, (t) => {
        if (pending) pending.reply += t
        scrollDown()
      })
      pending = null
      scrollDown()
    } catch (e) {
      pending = null
      error = e instanceof Error ? e.message : String(e)
      // Never eat a message: what they wrote goes back in the box.
      if (!draft) draft = keep || typed
      if (spots && !picked.cur) picked.cur = keepSpots
    } finally {
      sending = false
    }
  }

  function onKey(e: KeyboardEvent) {
    if (e.key !== 'Enter' || e.isComposing || touch || e.shiftKey || e.altKey) return
    e.preventDefault()
    send()
  }

  // A tap on a word to hear.
  function onClick(e: MouseEvent) {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button.say')
    if (b?.dataset.say) tutor.say(b.dataset.say)
  }

  // Sessions: Done for today asks the tutor for a short recap and draws the
  // session's end; coming back, a button starts the next one. The tutor knows
  // both messages (DONE and NEXT in worker/prompt.ts), and may offer Done for
  // today as a {{choose}} button too, so they match however punctuated.
  const DONE = 'Done for today.'
  const NEXT = "Let's start the next session."
  let now = $state(Date.now())
  $effect(() => {
    const t = setInterval(() => (now = Date.now()), 60_000)
    return () => clearInterval(t)
  })
  // Ended by their Done for today, or by the tutor closing it ({{end}}).
  const ended = (i: number) => msgs[i]?.role === 'assistant' && ((msgs[i - 1]?.role === 'user' && same(msgs[i - 1].content, DONE)) || closes(msgs[i].content))
  const resting = $derived.by(() => {
    const last = msgs.at(-1)
    if (!last || last.role !== 'assistant' || pending || tutor.busy) return false
    return ended(msgs.length - 1) || now - last.created_at > SESSION_GAP
  })
  // The button comes in under the last message: bring it into view.
  $effect(() => {
    if (resting) scrollDown()
  })

  // The + menu: each item sends its message to the tutor, some after asking.
  const ASKS = {
    topic: { label: 'Change topic', title: 'Change topic', body: 'What would you like to talk about?', message: '' },
  }
  let menu = $state(false)
  let asking = $state<keyof typeof ASKS | null>(null)
  // The topics to pick from, the course's own; the tutor gets the label
  // (worker/prompt.ts lists the same ones).
  const TOPICS = $derived(lang?.topics ?? [])
  let topic = $state<string | null>(null)
  let other = $state('')
  const chosen = $derived(topic === 'other' ? other.trim() : topic)
  function confirmAsk() {
    const a = asking && ASKS[asking]
    const message = asking === 'topic' ? (chosen ? `Let's switch topic: ${chosen}.` : '') : a?.message
    if (asking === 'topic' && !message) return
    asking = null
    topic = null
    other = ''
    if (message) send(message)
  }

  // Buttons for a choice only work on the latest reply.
  const live = (i: number) => i === msgs.length - 1 && !pending && !tutor.busy
  // A pause of half an hour starts a new session (GAP_MS in worker/timeline.ts).
  const SESSION_GAP = 30 * 60 * 1000
  const newSession = (i: number) => i === 0 || msgs[i].created_at - msgs[i - 1].created_at > SESSION_GAP || (msgs[i].role === 'user' && same(msgs[i].content, NEXT) && ended(i - 1))
  const sessionLabel = (ms: number) => {
    const d = new Date(ms)
    return `${d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })} · ${d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`
  }
</script>

{#snippet theirs(content: string)}
  {#each mine(content) as p, k (k)}
    {#if p.kind === 'show'}<Sentence show={p.text} />{:else if p.kind === 'numberline'}<NumberLine body={p.text} />{:else if p.kind === 'graph'}<Graph body={p.text} />{:else if p.kind === 'blanks'}<Blanks body={p.text} answer />{:else if math}<p>{@html withMath(p.text)}</p>{:else}<p>{p.text}</p>{/if}
  {/each}
{/snippet}

{#snippet reply(content: string, streaming: boolean, choose: boolean, seq?: number)}
  {#each parts(content, streaming) as p, k (k)}
    {#if p.kind === 'text'}{@html p.html}
    {:else if p.kind === 'passage'}<Passage {p} />
    {:else if p.kind === 'problem'}<div class="problem">{@html p.html}</div>
    {:else if p.kind === 'tool'}<Sentence task={p.task} live={choose} onsend={(t) => send(draft.trim() ? `${t}\n${draft.trim()}` : t)} />
    {:else if p.kind === 'show'}<Sentence show={p.text} />
    {:else if p.kind === 'blanks'}<Blanks body={p.body} live={choose} {typing} onsend={(t) => send(draft.trim() ? `${t}\n${draft.trim()}` : t)} />
    {:else if p.kind === 'plot' && p.widget === 'numberline'}<NumberLine body={p.body} live={choose} id={seq === undefined ? undefined : `${seq}:${k}`} />
    {:else if p.kind === 'plot'}<Graph body={p.body} live={choose} id={seq === undefined ? undefined : `${seq}:${k}`} />
    {:else if choose && p.kind === 'choices'}
      <div class="choices">
        {#each p.options as o (o)}<button class="choice" onclick={() => send(o)}>{o}</button>{/each}
      </div>
    {/if}
  {/each}
{/snippet}

<div class="chat">
  <div class="list" bind:this={list} onclick={onClick} role="presentation">
    {#if !account.user}
      <div class="intro">
        <h2>Learn by working it out.</h2>
        <p>Your tutor gives you one small piece at a time and asks you to work out what you haven't been told: a sentence in a new language, or the rule behind the English you already speak. You'll guess, get some wrong, and get there.</p>
        <button class="primary" onclick={() => login.signIn()}>Sign in with Google</button>
      </div>
    {:else if st && !st.connected}
      <div class="intro">
        <h2>Connect OpenRouter</h2>
        <p>The tutor runs on your own OpenRouter account, so you pay OpenRouter for what you use: a lesson costs a few cents.</p>
        <button class="primary" onclick={() => tutor.connect()}>Connect OpenRouter</button>
        <p class="small">Or paste a key in <a href="#/settings/openrouter">Settings</a>.</p>
      </div>
    {:else if tutor.messages && !msgs.length && !pending}
      <div class="intro">
        {#if lang}
          <h2>{lang.intro.title}</h2>
          <p>{lang.intro.body}</p>
          <p class="small">{lang.intro.small}</p>
        {/if}
        <button class="primary" onclick={() => send("Hi! Let's start.")}>Let's start</button>
      </div>
    {/if}

    {#if st?.connected && tutor.messages === null}
      <div class="loading" role="status" aria-label="Loading"><span class="dots"><i></i><i></i><i></i></span></div>
    {/if}

    {#key mathReady}
    {#each msgs as m, i (m.seq)}
      {#if newSession(i)}<div class="session"><span>{sessionLabel(m.created_at)}</span></div>{/if}
      {#if m.role === 'user'}
        <div class="msg user">{@render theirs(m.content)}</div>
      {:else}
        <div class="msg assistant">{@render reply(m.content, false, live(i), m.seq)}</div>
        {#if ended(i)}<div class="session end"><span>End of session · {sessionLabel(m.created_at)}</span></div>{/if}
      {/if}
    {/each}
    {/key}
    {#if pending}
      <div class="msg user">{@render theirs(pending.mine)}</div>
      <div class="msg assistant">
        {#if pending.reply}{@render reply(pending.reply, true, false)}{:else}<span class="dots"><i></i><i></i><i></i></span>{/if}
      </div>
    {/if}
    {#if resting && account.user && st?.connected}
      <div class="next"><button class="primary" onclick={() => send(NEXT)}>Start the next session</button></div>
    {/if}
    {#if error}
      <p class="error">{error}{#if error.includes('OpenRouter')} <a href="#/settings/openrouter">Settings</a>{/if}</p>
    {/if}
    {#if tutor.notice}
      <p class="error" role="status">{tutor.notice} <button class="link" onclick={() => (tutor.notice = null)}>OK</button></p>
    {/if}
  </div>

  {#if account.user && st?.connected}
    <div class="composer">
      {#if picked.cur}
        <!-- Spots tapped on a graph or a number line, sent with the message. -->
        <div class="chips">
          {#each picked.chips() as c, i (i)}
            <span class="chip">{c.replace(/-/g, '−')}<button onclick={() => picked.remove(i)} aria-label="Remove {c}">×</button></span>
          {/each}
        </div>
      {/if}
      <div class="box" bind:this={box}>
        {#if math}
        <MathBox bind:this={mbox} bind:value={draft} bind:on={mathOn} placeholder="Your answer…" onenter={() => !touch && send()} />
        {:else}
        <AutoTextarea
          bind:value={draft}
          onkeydown={onKey}
          rows={1}
          maxHeight={160}
          placeholder="Your answer…"
          lang={st.lang}
          autocomplete="off"
          autocapitalize="sentences"
          spellcheck="false"
        />
        {/if}
      </div>
      <div class="actions">
        <div class="more">
          <button class="dots-btn" onclick={() => (menu = !menu)} aria-label="More" aria-expanded={menu} disabled={tutor.busy || !msgs.length}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          </button>
          {#if menu}
            <button class="scrim" aria-label="Close" onclick={() => (menu = false)}></button>
            <div class="menu" role="menu">
              <button role="menuitem" onclick={() => ((menu = false), (asking = 'topic'))}>Change topic</button>
              <button role="menuitem" disabled={resting} onclick={() => ((menu = false), send(DONE))}>Done for today</button>
            </div>
          {/if}
        </div>
        {#if lang?.translit}
          <!-- Latin letters to Cyrillic as you type; off for writing English. -->
          <button class="script-btn" class:on={!!typing} onclick={() => tutor.setTyping(lang.code, !typing)} aria-pressed={!!typing} title={typing ? 'Typing Latin letters as Cyrillic' : 'Typing as is'}>
            {typing ? 'абв' : 'abc'}
          </button>
        {/if}
        {#if math}
          <!-- Math on and off at the caret, in the same box. -->
          <button class="script-btn sigma" class:on={mathOn} onpointerdown={(e) => e.preventDefault()} onclick={() => mbox?.toggle()} aria-pressed={mathOn} title={mathOn ? 'Typing math' : 'Typing text'}>∑</button>
        {/if}
        <button class="send" onclick={() => send()} disabled={(!draft.trim() && !picked.cur) || tutor.busy} aria-label="Send">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </button>
      </div>
    </div>
  {/if}
</div>

{#if asking}
  <div class="dialog-scrim" role="presentation" onclick={(e) => e.target === e.currentTarget && (asking = null)}>
    <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="ask-title">
      <h3 id="ask-title">{ASKS[asking].title}</h3>
      <p>{ASKS[asking].body}</p>
      {#if asking === 'topic'}
        <div class="topics" role="radiogroup" aria-label="Topic">
          {#each TOPICS as t (t.label)}
            <button class="topic" class:on={topic === t.label} role="radio" aria-checked={topic === t.label} onclick={() => (topic = t.label)}>
              <span>{t.label}</span><small>{t.hint}</small>
            </button>
          {/each}
          <button class="topic" class:on={topic === 'other'} role="radio" aria-checked={topic === 'other'} onclick={() => (topic = 'other')}>
            <span>Something else</span><small>Anything you like</small>
          </button>
          {#if topic === 'other'}
            <!-- svelte-ignore a11y_autofocus -->
            <input class="other" bind:value={other} placeholder="What would you like to talk about?" autofocus onkeydown={(e) => e.key === 'Enter' && confirmAsk()} />
          {/if}
        </div>
      {/if}
      <div class="dialog-buttons">
        <button class="quiet" onclick={() => ((asking = null), (topic = null), (other = ''))}>Cancel</button>
        <button class="primary" onclick={confirmAsk} disabled={asking === 'topic' && !chosen}>Switch</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .chat {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  .list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior-y: contain;
    padding: 12px 14px 20px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    max-width: 720px;
    width: 100%;
    margin: 0 auto;
    box-sizing: border-box;
  }
  .intro {
    margin: auto 0;
    padding: 20px 6px;
    text-align: center;
  }
  .intro h2 { font-weight: 600; font-size: 1.6rem; color: var(--accent-text); margin: 0 0 10px; }
  .intro p { color: var(--text-secondary); line-height: 1.5; margin: 0 0 18px; }
  .intro .small { font-size: 0.88rem; }
  .primary {
    padding: 11px 22px;
    border-radius: 999px;
    background: var(--accent);
    color: var(--bg-surface);
    font-weight: 500;
    font-size: 1rem;
    margin-bottom: 14px;
  }
  .session { display: flex; align-items: center; gap: 10px; font-size: 0.75rem; color: var(--text-secondary); padding: 14px 0 4px; }
  .session:first-child { padding-top: 4px; }
  .session::before, .session::after { content: ''; flex: 1; border-top: 1px solid var(--border); }
  .msg {
    max-width: 88%;
    line-height: 1.5;
    font-size: 1rem;
    overflow-wrap: anywhere;
  }
  .msg :global(p) { margin: 0 0 0.6em; }
  .msg :global(p:last-child) { margin-bottom: 0; }
  .msg :global(ul), .msg :global(ol) { margin: 0 0 0.6em; padding-inline-start: 1.3em; }
  .msg :global(blockquote) { margin: 0 0 0.6em; padding-inline-start: 10px; border-inline-start: 3px solid var(--border); color: var(--text-secondary); }
  .msg :global(pre) { margin: 0 0 0.6em; padding: 8px 10px; border-radius: 8px; background: var(--bg-hover); font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 0.82rem; line-height: 1.4; overflow-x: auto; white-space: pre; }
  .msg :global(.marked) { font-style: italic; white-space: nowrap; }
  /* Marked letters are green, the colour of a word to hear: enough to find
     them, not so much they shout. Blue is for controls. */
  .msg :global(.marked mark) { font: inherit; padding: 0; background: none; color: #1f8a4c; }
  :global(.dark) .msg :global(.marked mark) { color: #5fd08f; }
  .msg :global(.h) { font-weight: 600; }
  .assistant { align-self: flex-start; color: var(--text-primary); }
  .user {
    align-self: flex-end;
    background: var(--accent-soft);
    color: var(--text-primary);
    padding: 8px 13px;
    border-radius: 18px 18px 4px 18px;
    white-space: pre-wrap;
    user-select: text;
  }
  .assistant { user-select: text; }
  /* A word to hear: green, like the course app's, and tappable. */
  .msg :global(button.say) {
    display: inline;
    padding: 0 2px;
    margin: 0;
    border-radius: 4px;
    color: #1f8a4c;
    font: inherit;
    font-weight: 500;
    text-decoration: underline dotted;
    text-underline-offset: 3px;
    user-select: text;
  }
  :global(.dark) .msg :global(button.say) { color: #5fd08f; }
  .msg :global(button.say .ear) { display: inline; vertical-align: -1px; margin-inline-start: 3px; opacity: 0.7; }
  /* The label isn't the spelling, so it's set in italics. */
  .msg :global(button.say.hidden) { font-style: italic; }
  .msg :global(button.say:active) { background: color-mix(in srgb, #1f8a4c 15%, transparent); }
  .choices { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0 2px; }
  .choice {
    padding: 8px 14px;
    border-radius: 999px;
    border: 1px solid var(--accent);
    color: var(--accent-text);
    font: inherit;
    font-size: 0.95rem;
    text-align: start;
  }
  .choice:active { background: var(--accent-soft); }
  .msg :global(.passage) { max-width: 100%; }
  /* A problem to work out, in a card that stands out from the talk (widgets.ts, problem). */
  .problem { margin: 0.5em 0 0.7em; padding: 10px 14px; border: 1.5px solid color-mix(in srgb, var(--text-secondary) 45%, transparent); border-radius: 10px; background: var(--bg-surface); font-size: 1.06em; }
  .problem:last-child { margin-bottom: 0; }
  .problem :global(p) { margin: 0 0 0.5em; }
  .problem :global(p:last-child), .problem :global(ul:last-child), .problem :global(ol:last-child) { margin-bottom: 0; }
  .error { color: var(--danger); font-size: 0.9rem; text-align: center; margin: 4px 0; }
  .link { color: var(--accent-text); text-decoration: underline; font: inherit; }
  .loading { display: flex; justify-content: center; padding: 40px 0; }
  .dots { display: inline-flex; gap: 4px; padding: 6px 0; }
  .dots i { width: 6px; height: 6px; border-radius: 50%; background: var(--text-secondary); opacity: 0.4; animation: blink 1.2s infinite; }
  .dots i:nth-child(2) { animation-delay: 0.2s; }
  .dots i:nth-child(3) { animation-delay: 0.4s; }
  @keyframes blink { 50% { opacity: 1; } }
  .composer {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 8px 12px calc(6px + var(--safe-bottom));
    border-top: 1px solid var(--border);
    background: var(--bg-surface);
    max-width: 720px;
    width: 100%;
    margin: 0 auto;
    box-sizing: border-box;
  }
  .box { min-width: 0; display: flex; }
  .box :global(textarea) {
    font-size: 16px;
    line-height: 1.4;
    padding: 9px 14px;
    border-radius: 20px;
    display: block;
  }
  .actions { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .more { position: relative; }
  .dots-btn { width: 40px; height: 40px; display: grid; place-items: center; border-radius: 50%; color: var(--text-primary); background: var(--bg-hover); }
  .next { display: flex; justify-content: center; padding: 14px 0 6px; }
  .menu button:disabled { opacity: 0.4; }
  .dots-btn:disabled { opacity: 0.4; }
  .script-btn { margin-inline-start: auto; height: 32px; padding: 0 12px; border-radius: 16px; border: 1px solid var(--border); color: var(--text-secondary); font-size: 0.9rem; }
  .script-btn.on { color: var(--accent-text); border-color: var(--accent); }
  .sigma { font: 600 18px/1 Georgia, serif; min-width: 44px; }
  .sigma.on { background: var(--accent); color: var(--bg-surface); }
  .msg :global(.katex) { font-size: 1.08em; }
  .msg :global(.katex-display) { margin: 0.4em 0; overflow-x: auto; overflow-y: hidden; padding: 2px 0; }
  .scrim { position: fixed; inset: 0; z-index: 10; cursor: default; }
  .menu {
    position: absolute;
    bottom: 46px;
    left: 0;
    z-index: 11;
    min-width: 180px;
    padding: 6px 0;
    border-radius: 12px;
    background: var(--bg-raised, var(--bg-surface));
    border: 1px solid var(--border);
    box-shadow: 0 6px 24px rgb(0 0 0 / 0.25);
    display: flex;
    flex-direction: column;
  }
  .menu button { padding: 11px 16px; text-align: start; font-size: 0.95rem; color: var(--text-primary); }
  .menu button:active { background: var(--accent-soft); }
  .send {
    width: 40px;
    height: 40px;
    flex: none;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--accent);
    color: var(--bg-surface);
  }
  .send:disabled { opacity: 0.4; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 6px; }
  .chip { display: inline-flex; align-items: center; gap: 2px; padding: 2px 4px 2px 10px; border-radius: 999px; background: var(--accent-soft); color: var(--accent-text, var(--accent)); font-size: 0.85rem; }
  .chip button { width: 24px; height: 24px; border-radius: 50%; color: inherit; font-size: 1rem; line-height: 1; }
  .dialog-scrim { position: fixed; inset: 0; z-index: 20; background: rgb(0 0 0 / 0.45); display: grid; place-items: center; padding: 20px; }
  .dialog { width: 100%; max-width: 360px; padding: 20px; border-radius: 16px; background: var(--bg-surface); border: 1px solid var(--border); }
  .dialog h3 { margin: 0 0 8px; font-size: 1.1rem; }
  .dialog p { margin: 0 0 18px; color: var(--text-secondary); line-height: 1.45; }
  .topics { display: flex; flex-direction: column; gap: 8px; margin: -6px 0 18px; }
  .topic {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    padding: 10px 14px;
    border-radius: 12px;
    border: 1px solid var(--border);
    text-align: start;
    color: var(--text-primary);
    font-size: 0.98rem;
  }
  .topic small { color: var(--text-secondary); font-size: 0.8rem; }
  .topic.on { border-color: var(--accent); background: var(--accent-soft); }
  .other { width: 100%; box-sizing: border-box; padding: 9px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--bg-surface); color: var(--text-primary); font-size: 16px; }
  .dialog-buttons .primary:disabled { opacity: 0.4; }
  .dialog-buttons { display: flex; justify-content: flex-end; gap: 10px; }
  .dialog-buttons .primary { margin: 0; padding: 9px 18px; }
  .quiet { padding: 9px 14px; border-radius: 999px; color: var(--text-secondary); }
</style>
