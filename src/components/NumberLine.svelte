<script lang="ts">
  // A number line (src/lib/plot.ts): {{numberline: 0..2 by 1/4 | 1/2; A: 5/4}}
  // draws the line with its ticks and the points. With a task in front it's
  // live, and the learner places points on the ticks: tap, or press and slide
  // to the tick, and lift; tap a point again to take it off. The arrow keys
  // and Enter do the same. Send posts the line back with their points in
  // stars. Only whole numbers (and the ends) are labelled, so finding 3/4
  // means counting the quarters.
  import { type Q, encodeLine, eq, fmt, numberline, snap, val } from '../lib/plot'
  import Num from './Num.svelte'

  let { body, live = false, onsend }: { body: string; live?: boolean; onsend?: (text: string) => void } = $props()

  const spec = $derived(numberline(body))
  const W = 320
  const PAD = 22
  const Y = 42
  const H = 80

  const xOf = (v: number) => (spec ? PAD + ((v - val(spec.ax.from)) / (val(spec.ax.to) - val(spec.ax.from))) * (W - 2 * PAD) : 0)
  // Whole numbers to label, thinned out so they don't crowd, plus both ends.
  const labels = $derived.by(() => {
    if (!spec) return []
    const a = Math.ceil(val(spec.ax.from) - 1e-9)
    const b = Math.floor(val(spec.ax.to) + 1e-9)
    const every = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((k) => (b - a) / k <= 10) ?? 1000
    const out = new Map<number, string>()
    for (let n = Math.ceil(a / every) * every; n <= b; n += every) out.set(n, String(n))
    out.set(val(spec.ax.from), fmt(spec.ax.from, spec.ax.dec))
    out.set(val(spec.ax.to), fmt(spec.ax.to, spec.ax.dec))
    return [...out].map(([v, t]) => ({ v, t }))
  })
  const whole = (t: Q) => t.d === 1

  // ---- placing
  let placed = $state<Q[]>([])
  let ghost = $state<Q | null>(null)
  let svg = $state<SVGSVGElement>()
  const active = $derived(live && !!spec?.task)
  function at(e: PointerEvent): Q | null {
    if (!spec || !svg) return null
    const r = svg.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * W
    const v = val(spec.ax.from) + ((x - PAD) / (W - 2 * PAD)) * (val(spec.ax.to) - val(spec.ax.from))
    return snap(spec.ax, v)
  }
  function down(e: PointerEvent) {
    if (!active) return
    svg?.setPointerCapture(e.pointerId)
    ghost = at(e)
  }
  function move(e: PointerEvent) {
    if (active && ghost) ghost = at(e)
  }
  function up() {
    if (!ghost) return
    toggle(ghost)
    ghost = null
  }
  function toggle(v: Q) {
    placed = placed.some((p) => eq(p, v)) ? placed.filter((p) => !eq(p, v)) : [...placed, v].sort((a, b) => val(a) - val(b))
  }
  // From the keyboard, a cursor walks the ticks.
  let cursor = $state<number | null>(null)
  function key(e: KeyboardEvent) {
    if (!active || !spec) return
    const n = spec.ax.ticks.length
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      const d = e.key === 'ArrowRight' ? 1 : -1
      cursor = cursor === null ? (d > 0 ? 0 : n - 1) : Math.max(0, Math.min(n - 1, cursor + d))
    } else if ((e.key === 'Enter' || e.key === ' ') && cursor !== null) {
      e.preventDefault()
      toggle(spec.ax.ticks[cursor])
    }
  }
  const send = () => spec && onsend?.(encodeLine(spec, placed))
</script>

{#if !spec}
  <p><code>{body}</code></p>
{:else}
  <div class="plot" class:live={active}>
    {#if active}<p class="hint">{spec.task}</p>{/if}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (focusable only when live, as an application) -->
    <svg
      bind:this={svg}
      viewBox="0 0 {W} {H}"
      role={active ? 'application' : 'img'}
      aria-label={active ? `${spec.task}. Number line from ${fmt(spec.ax.from, spec.ax.dec)} to ${fmt(spec.ax.to, spec.ax.dec)}` : `Number line from ${fmt(spec.ax.from, spec.ax.dec)} to ${fmt(spec.ax.to, spec.ax.dec)}`}
      tabindex={active ? 0 : undefined}
      class:tappable={active}
      onpointerdown={down}
      onpointermove={move}
      onpointerup={up}
      onpointercancel={() => (ghost = null)}
      onkeydown={key}
      onblur={() => (cursor = null)}
    >
      <g class="axis">
        <line x1={PAD - 14} x2={W - PAD + 14} y1={Y} y2={Y} />
        <path d="M{PAD - 14} {Y} l7 -4 m-7 4 l7 4 M{W - PAD + 14} {Y} l-7 -4 m7 4 l-7 4" fill="none" />
        {#each spec.ax.ticks as t, k (k)}
          <line class:major={whole(t)} x1={xOf(val(t))} x2={xOf(val(t))} y1={Y - (whole(t) ? 7 : 4)} y2={Y + (whole(t) ? 7 : 4)} />
        {/each}
      </g>
      <g class="labels">
        {#each labels as l (l.v)}<Num text={l.t} x={xOf(l.v)} y={Y + 21} />{/each}
      </g>
      {#each spec.points as p, k (k)}
        {#if p.mine}
          <circle class="mine" cx={xOf(val(p.at))} cy={Y} r="6" />
        {:else}
          <circle class="point" cx={xOf(val(p.at))} cy={Y} r="5" />
          <g class="point-label"><Num text={p.label ?? fmt(p.at, spec.ax.dec)} x={xOf(val(p.at))} y={Y - 22} size={12} /></g>
        {/if}
      {/each}
      {#each placed as v (fmt(v))}<circle class="mine" cx={xOf(val(v))} cy={Y} r="6" />{/each}
      {#if ghost}<circle class="ghost" cx={xOf(val(ghost))} cy={Y} r="9" />{/if}
      {#if cursor !== null}<circle class="cursor" cx={xOf(val(spec.ax.ticks[cursor]))} cy={Y} r="9" />{/if}
    </svg>
    {#if active}
      <div class="send-row">
        <span class="note">{placed.length ? 'Tap a point to take it off' : 'Tap the line to place a point'}</span>
        <button class="send" disabled={!placed.length} onclick={send}>Send</button>
      </div>
    {/if}
  </div>
{/if}

<style>
  /* A set width: a bubble shrinks to its content, so 100% would be nothing to go on. */
  .plot { display: flex; flex-direction: column; margin: 0.2em 0 0.7em; width: 340px; max-width: 100%; }
  .plot:last-child { margin-bottom: 0; }
  .plot.live { padding: 10px 12px; border: 1px solid var(--border); border-radius: 12px; background: var(--bg-surface); }
  .hint { margin: 0 0 4px; font-size: 0.8rem; color: var(--text-secondary); }
  svg { width: 100%; height: auto; display: block; overflow: visible; user-select: none; -webkit-user-select: none; }
  svg.tappable { touch-action: none; cursor: pointer; outline: none; }
  svg.tappable:focus-visible { outline: 2px solid var(--accent-light); outline-offset: 2px; border-radius: 6px; }
  .axis { stroke: var(--text-secondary); stroke-width: 1.5; stroke-linecap: round; }
  .axis .major { stroke: var(--text-primary); stroke-width: 1.8; }
  .labels { color: var(--text-secondary); }
  .point { fill: var(--text-primary); }
  .point-label { color: var(--text-primary); }
  .mine { fill: var(--accent); stroke: var(--bg-surface); stroke-width: 2; }
  .ghost { fill: var(--accent); opacity: 0.25; }
  .cursor { fill: none; stroke: var(--accent); stroke-width: 1.5; }
  .send-row { display: flex; align-items: center; justify-content: flex-end; gap: 10px; margin-top: 6px; }
  .note { margin-inline-end: auto; font-size: 0.78rem; color: var(--text-secondary); }
  .send { padding: 6px 16px; border: none; border-radius: 999px; background: var(--accent); color: var(--bg-surface); font: inherit; font-size: 0.9rem; font-weight: 500; cursor: pointer; }
  .send:disabled { opacity: 0.4; cursor: default; }
</style>
