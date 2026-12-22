<script lang="ts" module>
  let ids = 0
</script>

<script lang="ts">
  // A graph (src/lib/plot.ts): {{graph: -5..5 | y = 2x + 1; P: (1, 3)}}
  // draws a grid with its axes, the curves (y = ..., or x = ... for an
  // upright line) and the points. With a task in front it's live, and the
  // learner places points where grid lines cross: tap, or press and slide
  // and lift; tap a point again to take it off. The arrow keys and Enter do
  // the same. Send posts the graph back with their points in stars.
  import { type Q, coord, encodeGraph, eq, fmt, graph, snap, val } from '../lib/plot'

  let { body, live = false, onsend }: { body: string; live?: boolean; onsend?: (text: string) => void } = $props()

  const spec = $derived(graph(body))
  const clip = `graph-clip-${++ids}`
  const W = 300
  const L = 30 // room for the y numbers
  const B = 22 // and the x numbers
  const T = 10
  const R = 12
  // Equal units when the ranges allow, within a shape that fits a phone.
  const H = $derived.by(() => {
    if (!spec) return 200
    const ratio = (val(spec.y.to) - val(spec.y.from)) / (val(spec.x.to) - val(spec.x.from))
    const pw = W - L - R
    return T + B + Math.round(Math.max(0.55, Math.min(1.25, ratio)) * pw)
  })
  const px = (x: number) => (spec ? L + ((x - val(spec.x.from)) / (val(spec.x.to) - val(spec.x.from))) * (W - L - R) : 0)
  const py = (y: number) => (spec ? H - B - ((y - val(spec.y.from)) / (val(spec.y.to) - val(spec.y.from))) * (H - T - B) : 0)

  // Grid lines and numbers, thinned out when there are many.
  const every = (n: number, most: number) => [1, 2, 5, 10, 20, 50, 100].find((k) => n / k <= most) ?? 100
  const xs = $derived(spec ? spec.x.ticks.map((t, i) => ({ t, i })) : [])
  const ys = $derived(spec ? spec.y.ticks.map((t, i) => ({ t, i })) : [])
  const xGrid = $derived(every(xs.length, 24))
  const yGrid = $derived(every(ys.length, 24))
  const xNum = $derived(every(xs.length, 10))
  const yNum = $derived(every(ys.length, 10))
  // Number labels step from zero when the axis crosses it, so 0 is always one.
  const zeroAt = (ax: { t: Q; i: number }[]) => ax.find((a) => a.t.n === 0)?.i ?? 0
  const shown = (i: number, ax: { t: Q; i: number }[], k: number) => (i - zeroAt(ax)) % k === 0

  const COLORS = ['var(--accent)', '#c0563b', '#3c8c58', '#8b5bb3']
  const pretty = (s: string) => s.replace(/\^2(?!\d)/g, '²').replace(/\^3(?!\d)/g, '³').replace(/\*/g, '·').replace(/-/g, '−')

  // Each curve sampled across the window, broken where it leaves the
  // picture by a long way or jumps (1/x at 0).
  const curves = $derived.by(() => {
    if (!spec) return []
    return spec.curves.map((c, k) => {
      const N = 400
      const [a, b] = c.over === 'x' ? [val(spec.x.from), val(spec.x.to)] : [val(spec.y.from), val(spec.y.to)]
      const span = c.over === 'x' ? H : W
      let d = ''
      let pen = false
      // Where the label goes: the curve's last point inside the picture,
      // away from the edges where it would be cut off if it can be.
      let end: { x: number; y: number } | null = null
      let roomy: { x: number; y: number } | null = null
      let prev: number | null = null
      for (let s = 0; s <= N; s++) {
        const t = a + ((b - a) * s) / N
        const v = c.f(t)
        const [X, Y] = c.over === 'x' ? [px(t), py(v)] : [px(v), py(t)]
        const out = c.over === 'x' ? Y : X
        if (!Number.isFinite(v) || Math.abs(out) > span * 6 || (prev !== null && Math.abs(out - prev) > span * 2)) {
          pen = false
          prev = Number.isFinite(v) ? out : null
          continue
        }
        d += `${pen ? 'L' : 'M'}${X.toFixed(1)} ${Y.toFixed(1)}`
        pen = true
        prev = out
        if (X >= L && X <= W - R && Y >= T && Y <= H - B) end = { x: X, y: Y }
        if (X >= L + 50 && X <= W - R && Y >= T + 16 && Y <= H - B - 4) roomy = { x: X, y: Y }
      }
      return { d, end: roomy ?? end, color: COLORS[k % COLORS.length], label: c.label ?? pretty(c.text) }
    })
  })
  // Labels that would sit on top of each other move apart.
  const labelY = $derived.by(() => {
    const ys: number[] = []
    for (const c of curves) {
      if (!c.end) {
        ys.push(0)
        continue
      }
      let y = c.end.y < T + 16 ? c.end.y + 14 : c.end.y - 7
      while (ys.some((o, k) => curves[k].end && Math.abs(o - y) < 12)) y += y > H / 2 ? -13 : 13
      ys.push(y)
    }
    return ys
  })

  // ---- placing
  let placed = $state<Array<{ x: Q; y: Q }>>([])
  let ghost = $state<{ x: Q; y: Q } | null>(null)
  let svg = $state<SVGSVGElement>()
  const active = $derived(live && !!spec?.task)
  function at(e: PointerEvent) {
    if (!spec || !svg) return null
    const r = svg.getBoundingClientRect()
    const X = ((e.clientX - r.left) / r.width) * W
    const Y = ((e.clientY - r.top) / r.height) * H
    const x = val(spec.x.from) + ((X - L) / (W - L - R)) * (val(spec.x.to) - val(spec.x.from))
    const y = val(spec.y.from) + ((H - B - Y) / (H - T - B)) * (val(spec.y.to) - val(spec.y.from))
    return { x: snap(spec.x, x), y: snap(spec.y, y) }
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
  const same = (a: { x: Q; y: Q }, b: { x: Q; y: Q }) => eq(a.x, b.x) && eq(a.y, b.y)
  function toggle(p: { x: Q; y: Q }) {
    placed = placed.some((q) => same(q, p)) ? placed.filter((q) => !same(q, p)) : [...placed, p]
  }
  // From the keyboard, a cursor walks the crossings, starting at the origin
  // (or the middle).
  let cursor = $state<{ i: number; j: number } | null>(null)
  function key(e: KeyboardEvent) {
    if (!active || !spec) return
    const dirs: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }
    if (e.key in dirs) {
      e.preventDefault()
      const [di, dj] = dirs[e.key]
      const c = cursor ?? { i: zeroAt(xs) || Math.floor(xs.length / 2), j: zeroAt(ys) || Math.floor(ys.length / 2) }
      cursor = cursor ? { i: Math.max(0, Math.min(xs.length - 1, c.i + di)), j: Math.max(0, Math.min(ys.length - 1, c.j + dj)) } : c
    } else if ((e.key === 'Enter' || e.key === ' ') && cursor) {
      e.preventDefault()
      toggle({ x: spec.x.ticks[cursor.i], y: spec.y.ticks[cursor.j] })
    }
  }
  const send = () => spec && onsend?.(encodeGraph(spec, placed))
  const name = $derived(spec ? `Graph, x from ${fmt(spec.x.from, spec.x.dec)} to ${fmt(spec.x.to, spec.x.dec)}, y from ${fmt(spec.y.from, spec.y.dec)} to ${fmt(spec.y.to, spec.y.dec)}` : '')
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
      aria-label={active ? `${spec.task}. ${name}` : name}
      tabindex={active ? 0 : undefined}
      class:tappable={active}
      onpointerdown={down}
      onpointermove={move}
      onpointerup={up}
      onpointercancel={() => (ghost = null)}
      onkeydown={key}
      onblur={() => (cursor = null)}
    >
      <defs><clipPath id={clip}><rect x={L} y={T} width={W - L - R} height={H - T - B} /></clipPath></defs>
      <g class="grid">
        {#each xs as a (a.i)}{#if shown(a.i, xs, xGrid)}<line x1={px(val(a.t))} x2={px(val(a.t))} y1={T} y2={H - B} />{/if}{/each}
        {#each ys as a (a.i)}{#if shown(a.i, ys, yGrid)}<line x1={L} x2={W - R} y1={py(val(a.t))} y2={py(val(a.t))} />{/if}{/each}
      </g>
      <g class="axes">
        {#if val(spec.x.from) <= 0 && val(spec.x.to) >= 0}<line x1={px(0)} x2={px(0)} y1={T} y2={H - B} />{/if}
        {#if val(spec.y.from) <= 0 && val(spec.y.to) >= 0}<line x1={L} x2={W - R} y1={py(0)} y2={py(0)} />{/if}
      </g>
      <g class="nums">
        {#each xs as a (a.i)}{#if shown(a.i, xs, xNum)}<text x={px(val(a.t))} y={H - B + 13} text-anchor="middle">{fmt(a.t, spec.x.dec).replace(/^-/, '−')}</text>{/if}{/each}
        {#each ys as a (a.i)}{#if shown(a.i, ys, yNum)}<text x={L - 5} y={py(val(a.t))} text-anchor="end" dominant-baseline="central">{fmt(a.t, spec.y.dec).replace(/^-/, '−')}</text>{/if}{/each}
        <text class="axis-name" x={W - R} y={H - B + 13} text-anchor="end" dx="-1" dy="-18">x</text>
        <text class="axis-name" x={L + 6} y={T + 8}>y</text>
      </g>
      <g clip-path="url(#{clip})">
        {#each curves as c, k (k)}<path d={c.d} fill="none" stroke={c.color} stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" />{/each}
      </g>
      {#each curves as c, k (k)}
        {#if c.end}
          <text class="curve-label" fill={c.color} x={Math.min(c.end.x, W - R - 2)} y={labelY[k]} text-anchor="end">{c.label}</text>
        {/if}
      {/each}
      {#each spec.points as p, k (k)}
        {#if p.mine}
          <circle class="mine" cx={px(val(p.x))} cy={py(val(p.y))} r="5.5" />
        {:else}
          <circle class="point" cx={px(val(p.x))} cy={py(val(p.y))} r="4.5" />
          <text class="point-label" x={px(val(p.x)) + 7} y={py(val(p.y)) - 7}>{p.label ?? coord(p, spec.x.dec, spec.y.dec).replace(/-/g, '−')}</text>
        {/if}
      {/each}
      {#each placed as p (coord(p))}<circle class="mine" cx={px(val(p.x))} cy={py(val(p.y))} r="5.5" />{/each}
      {#if ghost}<circle class="ghost" cx={px(val(ghost.x))} cy={py(val(ghost.y))} r="10" />{/if}
      {#if cursor}<circle class="cursor" cx={px(val(spec.x.ticks[cursor.i]))} cy={py(val(spec.y.ticks[cursor.j]))} r="9" />{/if}
    </svg>
    {#if active}
      <div class="send-row">
        <span class="note">{placed.length ? 'Tap a point to take it off' : 'Tap where two lines cross to place a point'}</span>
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
  .hint { margin: 0 0 6px; font-size: 0.8rem; color: var(--text-secondary); }
  svg { width: 100%; height: auto; display: block; user-select: none; -webkit-user-select: none; }
  svg.tappable { touch-action: none; cursor: crosshair; outline: none; }
  svg.tappable:focus-visible { outline: 2px solid var(--accent-light); outline-offset: 2px; border-radius: 6px; }
  .grid { stroke: var(--border); stroke-width: 1; }
  .axes { stroke: var(--text-secondary); stroke-width: 1.6; }
  .nums { fill: var(--text-secondary); font-size: 10px; }
  .axis-name { font-style: italic; font-size: 11px; fill: var(--text-primary); }
  .curve-label { font-size: 11px; font-weight: 600; paint-order: stroke; stroke: var(--bg-raised); stroke-width: 3px; }
  .point { fill: var(--text-primary); }
  .point-label { fill: var(--text-primary); font-size: 11px; paint-order: stroke; stroke: var(--bg-raised); stroke-width: 3px; }
  .mine { fill: var(--accent); stroke: var(--bg-surface); stroke-width: 2; }
  .ghost { fill: var(--accent); opacity: 0.25; }
  .cursor { fill: none; stroke: var(--accent); stroke-width: 1.5; }
  .send-row { display: flex; align-items: center; justify-content: flex-end; gap: 10px; margin-top: 6px; }
  .note { margin-inline-end: auto; font-size: 0.78rem; color: var(--text-secondary); }
  .send { padding: 6px 16px; border: none; border-radius: 999px; background: var(--accent); color: var(--bg-surface); font: inherit; font-size: 0.9rem; font-weight: 500; cursor: pointer; }
  .send:disabled { opacity: 0.4; cursor: default; }
</style>
