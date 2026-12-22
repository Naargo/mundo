<script lang="ts">
  // A number as SVG text at (x, y), centred: a fraction is drawn stacked,
  // the way a learner writes it on paper, so 3/4 on a number line reads as
  // three quarters and not as a division to work out.
  let { text, x, y, size = 11, cls = '' }: { text: string; x: number; y: number; size?: number; cls?: string } = $props()
  const frac = $derived(text.match(/^(-?)(\d+)\/(\d+)$/))
</script>

{#if frac}
  {@const w = Math.max(frac[2].length, frac[3].length) * size * 0.62 + 2}
  {@const minus = frac[1] ? size * 0.7 : 0}
  <g class="num {cls}" font-size={size * 0.9}>
    {#if minus}<text x={x - w / 2 - minus / 2} y={y} text-anchor="middle" dominant-baseline="central">−</text>{/if}
    <text x={x + minus / 4} y={y - size * 0.55} text-anchor="middle" dominant-baseline="central">{frac[2]}</text>
    <line x1={x - w / 2 + minus / 4} x2={x + w / 2 + minus / 4} y1={y} y2={y} stroke="currentColor" stroke-width="1" />
    <text x={x + minus / 4} y={y + size * 0.6} text-anchor="middle" dominant-baseline="central">{frac[3]}</text>
  </g>
{:else}
  <text class="num {cls}" {x} {y} font-size={size} text-anchor="middle" dominant-baseline="central">{text.replace(/^-/, '−')}</text>
{/if}

<style>
  .num { fill: currentColor; }
</style>
