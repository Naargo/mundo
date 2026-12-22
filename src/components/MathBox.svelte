<script lang="ts">
  // The message box for math courses: text and math in one box (lib/mathedit.ts).
  // A hidden field takes the keyboard, since a phone only opens its keyboard
  // for a real field, and whatever changes in it becomes typing or
  // backspaces. While math is on, a row of keys sits above the box for what a
  // phone's letter keyboard hides.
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
  let field = $state<HTMLInputElement>()
  let box = $state<HTMLElement>()

  const CARET = '<span class="caret"></span>'
  function show() {
    html = d.empty ? (focused ? CARET : '') + `<span class="hint">${placeholder}</span>` : d.draw(CARET)
    on = d.inMath
    written = d.toString()
    value = written
    // Keep the field at the caret, so the phone scrolls to where we type.
    requestAnimationFrame(() => {
      const c = box?.querySelector('.caret')
      if (!c || !box || !field) return
      const r = c.getBoundingClientRect()
      const b = box.getBoundingClientRect()
      field.style.left = `${r.left - b.left + box.scrollLeft}px`
      field.style.top = `${r.top - b.top + box.scrollTop}px`
      c.scrollIntoView({ block: 'nearest' })
    })
  }
  // A new value from outside (sent and cleared, or put back after a failed
  // send) starts the box again from it.
  $effect(() => {
    if (value !== written) {
      d = MathDoc.parse(value)
      show()
    }
  })
  show()

  const SENT = '\u200b\u200b'
  let last = SENT
  function reset() {
    if (field) field.value = last = SENT
  }
  function oninput(e: Event) {
    const v = field!.value
    let p = 0
    while (p < last.length && p < v.length && last[p] === v[p]) p++
    for (let k = 0; k < last.length - p; k++) d.back()
    for (const c of v.slice(p)) if (c !== '\u200b') d.type(c)
    last = v
    if (!(e as InputEvent).isComposing && (v.length > 24 || v.length < 2)) reset()
    show()
  }
  function onkeydown(e: KeyboardEvent) {
    if (e.key === 'ArrowRight') d.right()
    else if (e.key === 'ArrowLeft') d.left()
    else if (e.key === 'Backspace') d.back()
    else if (e.key === 'Enter') {
      if (!e.isComposing) onenter?.()
    } else return
    e.preventDefault()
    show()
  }
  // A tap puts the caret before or after whatever it landed on.
  function onpointerdown(e: PointerEvent) {
    if (e.target === field) return
    e.preventDefault()
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-l]')
    if (a) {
      const r = a.getBoundingClientRect()
      d.place(Number(a.dataset.l), Number(a.dataset.i), e.clientX > r.left + r.width / 2)
    } else d.end()
    field?.focus()
    show()
  }

  // For the ∑ button, and the keys.
  function act(f: () => void) {
    f()
    show()
    field?.focus()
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
  <input
    bind:this={field}
    value={SENT}
    {oninput}
    {onkeydown}
    oncompositionend={reset}
    onfocus={() => ((focused = true), show())}
    onblur={() => ((focused = false), show())}
    autocomplete="off"
    autocapitalize="off"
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
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    cursor: text;
  }
  .mbox.focused { border-color: var(--accent-light); }
  .mbox.on { border-color: var(--accent); }
  input {
    position: absolute;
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
    -webkit-box-decoration-break: clone;
    box-decoration-break: clone;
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
