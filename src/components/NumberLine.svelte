<script lang="ts">
  // A number line (src/lib/plot.ts): {{numberline: 0..2 by 1/4 | 1/2; A: 5/4}}
  // draws the line with its ticks and the points. Only whole numbers (and the
  // ends) are labelled, so finding 3/4 means counting the quarters, and a tap
  // or a hover never shows the value of a tick without a label. A tap puts
  // the spot in the message box as a chip (lib/picked.svelte.ts), snapped to
  // a tick or one of the tutor's points; a tap on it again takes it off.
  // With a task in front and live, the arrow keys and Enter place points too.
  import { type Q, encodeLine, fmt, numberline, snap, val } from '../lib/plot'
  import { type Spot, picked } from '../lib/picked.svelte'
  import Num from './Num.svelte'

  // id: the message and the part, when a tap should pick the spot. Without
  // one (their own bubble, a reply still streaming) a tap only shows values.
  let { body, live = false, id }: { body: string; live?: boolean; id?: string } = $props()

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

  // ---- reading and picking spots
  let svg = $state<SVGSVGElement>()
  const task = $derived(live && !!spec?.task)
  const NEAR = 14
  const labelled = (t: Q) => labels.some((l) => Math.abs(l.v - val(t)) < 1e-9)

  // The spot under X: one of the tutor's points, or the nearest tick.
  function hit(X: number): Spot | null {
    if (!spec || X < PAD - 14 || X > W - PAD + 14) return null
    let best = NEAR
    let point: Spot | null = null
    for (const p of spec.points) {
      const d = Math.abs(xOf(val(p.at)) - X)
      if (p.mine || d >= best) continue
      best = d
      const v = fmt(p.at, spec.ax.dec)
      point = { enc: p.label ? `${p.label}: ${v}` : v, show: p.label ?? v, x: val(p.at), y: 0, point: true }
    }
    if (point) return point
    const t = snap(spec.ax, val(spec.ax.from) + ((X - PAD) / (W - 2 * PAD)) * (val(spec.ax.to) - val(spec.ax.from)))
    const v = fmt(t, spec.ax.dec)
    return { enc: v, show: labelled(t) ? v : undefined, x: val(t), y: 0 }
  }
  const near = (a: Spot) => (b: Spot) => Math.abs(xOf(a.x) - xOf(b.x)) < 4
  const spots = $derived(id ? picked.on(id) : [])
  let tapped = $state<Spot | null>(null)
  let hover = $state<Spot | null>(null)
  let ghost = $state<Spot | null>(null)

  function where(e: PointerEvent): Spot | null {
    if (!svg) return null
    const r = svg.getBoundingClientRect()
    return hit(((e.clientX - r.left) / r.width) * W)
  }
  function down(e: PointerEvent) {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    ghost = where(e)
  }
  function move(e: PointerEvent) {
    if (ghost) ghost = where(e) ?? ghost
    else if (e.pointerType === 'mouse') hover = where(e)
  }
  function up() {
    if (ghost) choose(ghost)
    ghost = null
  }
  function choose(s: Spot) {
    if (id && spec) picked.toggle(id, (encs) => encodeLine(spec, encs), s, near(s))
    else tapped = tapped && near(s)(tapped) ? null : s
  }

  // From the keyboard, in a task, a cursor walks the ticks.
  let cursor = $state<number | null>(null)
  function key(e: KeyboardEvent) {
    if (!task || !spec) return
    const n = spec.ax.ticks.length
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      const d = e.key === 'ArrowRight' ? 1 : -1
      cursor = cursor === null ? (d > 0 ? 0 : n - 1) : Math.max(0, Math.min(n - 1, cursor + d))
    } else if ((e.key === 'Enter' || e.key === ' ') && cursor !== null) {
      e.preventDefault()
      choose(hit(xOf(val(spec.ax.ticks[cursor])))!)
    }
  }
  const name = $derived(spec ? `Number line from ${fmt(spec.ax.from, spec.ax.dec)} to ${fmt(spec.ax.to, spec.ax.dec)}` : '')
</script>

{#if !spec}
  <p><code>{body}</code></p>
{:else}
  <div class="plot" class:live={task}>
    {#if task}<p class="hint">{spec.task}</p>{/if}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (focusable only in a task, as an application) -->
    <svg
      bind:this={svg}
      viewBox="0 0 {W} {H}"
      role={task ? 'application' : 'img'}
      aria-label={task ? `${spec.task}. ${name}` : name}
      tabindex={task ? 0 : undefined}
      class:task
      onpointerdown={down}
      onpointermove={move}
      onpointerup={up}
      onpointercancel={() => (ghost = null)}
      onpointerleave={() => (hover = null)}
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
          {#if p.label}<g class="point-label"><Num text={p.label} x={xOf(val(p.at))} y={Y - 22} size={12} /></g>{/if}
        {:else}
          <circle class="point" cx={xOf(val(p.at))} cy={Y} r="5" />
          <g class="point-label"><Num text={p.label ?? fmt(p.at, spec.ax.dec)} x={xOf(val(p.at))} y={Y - 22} size={12} /></g>
        {/if}
      {/each}
      {#each [...spots, ...(tapped && !ghost ? [tapped] : [])] as s, k (k)}
        <circle class="mine" cx={xOf(s.x)} cy={Y} r="6" />
        {#if s.show && !s.point}<g class="spot-label"><Num text={s.show} x={xOf(s.x)} y={Y - 22} size={12} /></g>{/if}
      {/each}
      {#each [ghost ?? hover].filter((s): s is Spot => !!s) as s (s.enc)}
        <circle class="ghost" cx={xOf(s.x)} cy={Y} r="9" />
        {#if s.show && !s.point}<g class="spot-label"><Num text={s.show} x={xOf(s.x)} y={Y - 22} size={12} /></g>{/if}
      {/each}
      {#if cursor !== null}<circle class="cursor" cx={xOf(val(spec.ax.ticks[cursor]))} cy={Y} r="9" />{/if}
    </svg>
    {#if task}
      <p class="note">{spots.length ? 'Tap a point again to take it off, and send with the arrow below.' : 'Tap the line to place a point.'}</p>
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
  svg { touch-action: pan-y; cursor: pointer; }
  svg.task { outline: none; }
  svg.task:focus-visible { outline: 2px solid var(--accent-light); outline-offset: 2px; border-radius: 6px; }
  .axis { stroke: var(--text-secondary); stroke-width: 1.5; stroke-linecap: round; }
  .axis .major { stroke: var(--text-primary); stroke-width: 1.8; }
  .labels { color: var(--text-secondary); }
  .point { fill: var(--text-primary); }
  .point-label { color: var(--text-primary); }
  .mine { fill: var(--accent); stroke: var(--bg-surface); stroke-width: 2; }
  .ghost { fill: var(--accent); opacity: 0.25; }
  .cursor { fill: none; stroke: var(--accent); stroke-width: 1.5; }
  .spot-label { color: var(--accent-text, var(--accent)); pointer-events: none; }
  .note { margin: 6px 0 0; font-size: 0.78rem; color: var(--text-secondary); }
</style>
