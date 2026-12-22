<script lang="ts">
  // The message box for math courses: text and math in one box (lib/mathedit.ts).
  // Two hidden fields take the keyboard, since a phone only opens one for a
  // real field. While they type text, the text field holds the message's
  // text, each run of math as one character, so the phone's autocorrect and
  // suggestions work on their words; whatever it changes comes back into
  // the message. While they type math, the math field has autocorrect off,
  // and whatever changes in it becomes typing or backspaces. Eli found a
  // box with no autocorrect at all hard to write text in. While math is on,
  // a row of keys sits above the box for what a phone's letter keyboard
  // hides.
  import { MathDoc } from '../lib/mathedit'

  let {
    value = $bindable(''),
    on = $bindable(false),
    placeholder = '',
    onenter,
  }: { value?: string; on?: boolean; placeholder?: string; onenter?: () => void } = $props()

  let d = MathDoc.parse(value)
  let written = value
  let html = $state('')
  let focused = $state(false)
  let tf = $state<HTMLTextAreaElement>()
  let mf = $state<HTMLInputElement>()
  let box = $state<HTMLElement>()

  const CARET = '<span class="caret"></span>'
  const SENT = '\u200b\u200b'
  let lastT = ''
  let lastM = SENT
  let composing = false

  function show() {
    html = d.empty ? (focused ? CARET : '') + `<span class="hint">${placeholder}</span>` : d.draw(CARET)
    on = d.inMath
    written = d.toString()
    value = written
    sync()
    // Keep the fields at the caret, so the phone scrolls to where we type.
    requestAnimationFrame(() => {
      const c = box?.querySelector('.caret')
      if (!c || !box) return
      const r = c.getBoundingClientRect()
      const b = box.getBoundingClientRect()
      for (const f of [tf, mf]) {
        if (!f) continue
        f.style.left = `${r.left - b.left + box.scrollLeft}px`
        f.style.top = `${r.top - b.top + box.scrollTop}px`
      }
      // Scroll the box alone to the caret: scrollIntoView moves the page too.
      if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom + 4
      else if (r.top < b.top) box.scrollTop -= b.top - r.top + 4
    })
  }
  // The field for the mode we're in has the focus, and the text field
  // matches the message.
  function sync() {
    if (!tf || !mf || composing) return
    const had = document.activeElement === tf || document.activeElement === mf
    if (d.inMath) {
      if (had && document.activeElement !== mf) mf.focus()
      return
    }
    const m = d.mirror()
    if (tf.value !== m) tf.value = m
    lastT = m
    if (tf.selectionStart !== d.cur.i || tf.selectionEnd !== d.cur.i) tf.setSelectionRange(d.cur.i, d.cur.i)
    if (had && document.activeElement !== tf) tf.focus()
  }
  // A new value from outside (sent and cleared, or put back after a failed
  // send) starts the box again from it.
  $effect(() => {
    if (value !== written) {
      d = MathDoc.parse(value)
      show()
    }
  })
  $effect(() => {
    if (tf) show()
  })

  // Text: whatever changed in the field changes in the message, a typed
  // letter or a whole word autocorrect replaced.
  function onText() {
    const a = lastT
    const b = tf!.value
    let p = 0
    while (p < a.length && p < b.length && a[p] === b[p]) p++
    let s = 0
    while (s < a.length - p && s < b.length - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++
    const gone = a.slice(p, a.length - s)
    const added = b.slice(p, b.length - s)
    if (!gone && /^[0-9]$/.test(added) && !composing) {
      // A number starts math by itself.
      d.moveTo(p)
      d.toggle()
      d.type(added)
    } else if (!gone && added === '^' && !composing && /(^|[^\p{L}])\p{L}$/u.test(a.slice(0, p))) {
      // x^ starts math too: the letter on its own before it, then a power.
      const x = a[p - 1]
      d.replace(p - 1, p, '')
      d.toggle()
      d.type(x)
      d.box('sup')
    } else if (gone === '\ufffc' && !added) {
      // A backspace into a run of math goes into the math, as it does on a computer.
      d.moveTo(p + 1)
      d.back()
    } else {
      d.replace(p, p + gone.length, added)
      if (!composing) d.moveTo(tf!.selectionStart ?? p + added.length)
    }
    lastT = b
    show()
  }
  // Math: the field keeps a little filler and every change is typing.
  function onMath(e: Event) {
    const v = mf!.value
    let p = 0
    while (p < lastM.length && p < v.length && lastM[p] === v[p]) p++
    const gone = lastM.slice(p)
    const added = v.slice(p)
    if (gone === ' ' && /^[.,،]\s?$/.test(added)) {
      // The keyboard turned two spaces into ". " or ", ": that's the second
      // space, which steps out of math.
      d.type(' ')
    } else {
      // A space made nothing in the message, so deleting one deletes nothing.
      for (const c of gone) if (c !== ' ') d.back()
      for (const c of added) if (c !== '\u200b') d.type(c)
    }
    lastM = v
    if (!(e as InputEvent).isComposing && (v.length > 24 || v.length < 2)) mf!.value = lastM = SENT
    show()
  }
  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'ArrowRight') d.right()
    else if (e.key === 'ArrowLeft') d.left()
    else if (e.key === 'Backspace') {
      // In text, the field deletes letters itself (so autocorrect can undo);
      // only a run of math before the caret is ours.
      if (!d.inMath && d.before?.t !== 'math') return
      d.back()
    } else if (e.key === 'Enter') {
      if (e.isComposing) return
      // As in the other courses' box: on a computer Enter sends and
      // Shift+Enter is a new line; on a phone return is a new line.
      if (!touch && !e.shiftKey) {
        // Sending clears the value from outside; drawing now would write
        // the old message straight back into it.
        e.preventDefault()
        onenter?.()
        return
      } else if (!d.inMath) return
      else {
        d.toggle()
        d.type('\n')
      }
    } else return
    e.preventDefault()
    show()
  }
  // The caret moved inside the text field (a long press, the space bar on
  // an iPhone): move ours with it.
  function onselect() {
    if (d.inMath || composing || document.activeElement !== tf || tf!.selectionStart !== tf!.selectionEnd) return
    if (tf!.selectionStart !== d.cur.i) {
      d.moveTo(tf!.selectionStart ?? 0)
      show()
    }
  }
  $effect(() => {
    document.addEventListener('selectionchange', onselect)
    return () => document.removeEventListener('selectionchange', onselect)
  })

  // A tap puts the caret before or after whatever it landed on.
  function onpointerdown(e: PointerEvent) {
    if (e.target === tf || e.target === mf) return
    e.preventDefault()
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-l]')
    if (a) {
      const r = a.getBoundingClientRect()
      d.place(Number(a.dataset.l), Number(a.dataset.i), e.clientX > r.left + r.width / 2)
    } else d.end()
    focus()
    show()
  }
  const touch = matchMedia('(hover: none) and (pointer: coarse)').matches
  const focus = () => (d.inMath ? mf : tf)?.focus()

  // For the ∑ button, and the keys.
  function act(f: () => void) {
    d.spaced = false
    f()
    focus()
    show()
  }
  export function toggle() {
    act(() => d.toggle())
  }
  const keep = (e: Event) => e.preventDefault()
  const KEYS: Array<[string, string, () => void]> = [
    ['←', 'Left', () => d.left()],
    ['→', 'Right', () => d.right()],
    ['a/b', 'Fraction', () => d.fraction()],
    ['x²', 'Power', () => d.box('sup')],
    ['√', 'Square root', () => d.box('sqrt')],
    ['(', '(', () => d.type('(')],
    [')', ')', () => d.type(')')],
    ['×', 'Times', () => d.type('*')],
    ['÷', 'Divided by', () => d.type('÷')],
    ['−', 'Minus', () => d.type('-')],
    ['=', 'Equals', () => d.type('=')],
    ['π', 'Pi', () => d.symbol('pi')],
  ]
  const onfocus = () => ((focused = true), show())
  // Moving between the two fields blurs one and focuses the other: only a
  // blur that leaves both is a blur.
  const onblur = () => setTimeout(() => {
    if (document.activeElement !== tf && document.activeElement !== mf) ((focused = false), show())
  })
</script>

<div class="wrap">
{#if on}
  <div class="keys" role="toolbar" aria-label="Math keys">
    {#each KEYS as [label, name, f] (label)}
      <button type="button" aria-label={name} onpointerdown={keep} onclick={() => act(f)}>{label}</button>
    {/each}
  </div>
{/if}
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="mbox" class:on class:focused bind:this={box} {onpointerdown} role="textbox" tabindex="-1" aria-label={placeholder}>
  <textarea
    bind:this={tf}
    rows="1"
    oninput={onText}
    {onkeydown}
    oncompositionstart={() => (composing = true)}
    oncompositionend={() => ((composing = false), onText())}
    {onfocus}
    {onblur}
    autocomplete="off"
    autocapitalize="sentences"
    autocorrect="on"
    spellcheck="true"
    aria-hidden="true"
  ></textarea>
  <input
    bind:this={mf}
    value={SENT}
    oninput={onMath}
    {onkeydown}
    oncompositionend={() => mf && (mf.value = lastM = SENT)}
    {onfocus}
    {onblur}
    autocomplete="off"
    autocapitalize="off"
    autocorrect="off"
    spellcheck="false"
    aria-hidden="true"
  />
  <span class="view">{@html html}</span>
</div>
</div>

<style>
  .wrap { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
  .keys { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; padding-bottom: 2px; }
  .keys button {
    flex: none;
    min-width: 42px;
    height: 38px;
    padding: 0 10px;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--bg-raised, var(--bg-surface));
    color: var(--text-primary);
    font: 18px/1 'Times New Roman', Georgia, serif;
    touch-action: manipulation;
  }
  .keys button:active { background: var(--accent-soft); }
  .mbox {
    position: relative;
    flex: 1;
    min-width: 0;
    min-height: 40px;
    max-height: 160px;
    overflow-y: auto;
    box-sizing: border-box;
    padding: 9px 14px;
    border-radius: 20px;
    border: 1px solid var(--border);
    background: var(--bg-raised, var(--bg-surface));
    color: var(--text-primary);
    font-size: 16px;
    line-height: 1.5;
    overflow-wrap: anywhere;
    cursor: text;
  }
  .view { white-space: pre-wrap; }
  .mbox.focused { border-color: var(--accent-light); }
  .mbox.on { border-color: var(--accent); }
  input, textarea {
    position: absolute;
    resize: none;
    overflow: hidden;
    left: 14px;
    top: 9px;
    width: 2px;
    height: 22px;
    padding: 0;
    border: 0;
    opacity: 0;
    font-size: 16px;
    background: transparent;
    color: transparent;
    caret-color: transparent;
    pointer-events: none;
  }
  .view :global(.hint) { color: var(--text-secondary); }
  .view :global(.mrun) {
    background: var(--accent-soft);
    border-radius: 6px;
    padding: 1px 3px;
    font-family: 'Times New Roman', Georgia, serif;
    font-size: 1.12em;
    /* A box of its own, so the patch covers a fraction's top and bottom
       too; inline, it only covered a line of text. It still wraps inside. */
    display: inline-block;
    max-width: 100%;
  }
  .view :global(.op) { padding: 0 0.18em; }
  .view :global(.fn) { padding-right: 0.12em; }
  .view :global(.frac) { display: inline-flex; flex-direction: column; vertical-align: middle; text-align: center; margin: 0 0.1em; font-size: 0.92em; line-height: 1.15; }
  .view :global(.frac > span) { display: block; padding: 0 0.15em; }
  .view :global(.frac > .den) { border-top: 1.5px solid currentColor; }
  .view :global(sup) { font-size: 0.72em; line-height: 0; vertical-align: 0.7em; }
  .view :global(.sqrt) { display: inline-flex; align-items: stretch; }
  .view :global(.sqrt > .rad) { line-height: 1; }
  .view :global(.sqrt > .und) { border-top: 1.5px solid currentColor; padding: 0 0.1em; }
  .view :global(.ph) { display: inline-block; min-width: 0.7em; height: 1em; vertical-align: -0.1em; border: 1px dashed var(--accent-light); border-radius: 3px; }
  .view :global(.caret) { display: inline-block; width: 0; height: 1.15em; vertical-align: -0.2em; border-left: 2px solid var(--accent); margin-right: -2px; visibility: hidden; }
  .focused .view :global(.caret) { visibility: visible; animation: caret 1.06s steps(1) infinite; }
  @keyframes caret { 50% { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .focused .view :global(.caret) { animation: none; } }
</style>
