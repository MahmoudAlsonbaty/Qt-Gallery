<script lang="ts">
  // Plots an easing curve (time → progress) with a dot that rides it as the animation plays.
  let {
    fn,
    t = 0,
    width = 180,
    height = 130,
    label = '',
    active = true,
  }: { fn: (t: number) => number; t?: number; width?: number; height?: number; label?: string; active?: boolean } = $props();

  const N = 120;
  const samples = $derived(Array.from({ length: N + 1 }, (_, i) => fn(i / N)));
  // Fit the y range so overshooting curves (Back, Elastic) stay inside the box.
  const lo = $derived(Math.min(0, ...samples));
  const hi = $derived(Math.max(1, ...samples));
  const pad = 10;
  const X = (x: number) => pad + x * (width - pad * 2);
  const Y = $derived((y: number) => height - pad - ((y - lo) / (hi - lo || 1)) * (height - pad * 2));
  const path = $derived(samples.map((v, i) => `${i ? 'L' : 'M'}${X(i / N).toFixed(1)},${Y(v).toFixed(1)}`).join(''));
  const yNow = $derived(fn(Math.min(1, Math.max(0, t))));
</script>

<svg class="graph" viewBox="0 0 {width} {height}" {width} {height} role="img" aria-label="Easing curve {label}">
  <!-- 0 and 1 reference lines -->
  <line class="ref" x1={X(0)} x2={X(1)} y1={Y(0)} y2={Y(0)} />
  <line class="ref" x1={X(0)} x2={X(1)} y1={Y(1)} y2={Y(1)} />
  <line class="lin" x1={X(0)} y1={Y(0)} x2={X(1)} y2={Y(1)} />
  <path d={path} class="curve" />
  {#if active}
    <line class="now" x1={X(t)} x2={X(t)} y1={pad} y2={height - pad} />
    <line class="now" x1={X(0)} x2={X(t)} y1={Y(yNow)} y2={Y(yNow)} />
    <circle cx={X(t)} cy={Y(yNow)} r="4.5" class="dot" />
  {/if}
  <text x={X(0)} y={Y(1) - 3} class="lbl">1</text>
  <text x={X(0)} y={Y(0) + 11} class="lbl">0</text>
  <text x={X(1)} y={height - 1} class="lbl end">time →</text>
  {#if label}<text x={X(1)} y={11} class="lbl end name">{label}</text>{/if}
</svg>

<style>
  .graph { display: block; overflow: visible; }
  .ref { stroke: color-mix(in srgb, var(--q-text) 14%, transparent); stroke-width: 1; }
  .lin { stroke: color-mix(in srgb, var(--q-text) 16%, transparent); stroke-dasharray: 3 3; }
  .curve { fill: none; stroke: #41cd52; stroke-width: 2.2; stroke-linejoin: round; }
  .now { stroke: color-mix(in srgb, #41cd52 45%, transparent); stroke-dasharray: 2 2; }
  .dot { fill: #fff; stroke: #41cd52; stroke-width: 2.5; }
  .lbl { font: 9.5px var(--mono); fill: var(--q-text-dim); }
  .end { text-anchor: end; }
  .name { fill: var(--q-text); font-weight: 600; }
</style>
