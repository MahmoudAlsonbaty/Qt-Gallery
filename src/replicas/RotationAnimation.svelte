<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import type { Values } from '../lib/types';
  import { easingFrom } from '../anim/easing';
  import { rotationDelta } from '../anim/rotation';
  import { Player } from '../anim/player.svelte';
  import Transport from '../anim/Transport.svelte';
  import EasingGraph from '../anim/EasingGraph.svelte';
  import '../anim/anim.css';

  let { values = $bindable(), emit = () => {} }: { values: Values; emit?: (s: string, a?: string) => void } = $props();

  const from = $derived(Number(values.from));
  const to = $derived(Number(values.to));
  const dir = $derived(String(values.direction ?? 'Numerical'));
  const fn = $derived(easingFrom(values));
  const delta = $derived(rotationDelta(from, to, dir));
  const loops = $derived(values.loops === 'Animation.Infinite' ? -1 : Number(values.loops ?? 1));

  const player = new Player({
    duration: () => Number(values.duration),
    loops: () => loops,
    alwaysRunToEnd: () => Boolean(values.alwaysRunToEnd),
    emit: (s, a) => {
      if (s === 'started') values.running = true;
      if (s === 'stopped') values.running = false;
      emit(s, a);
    },
  });
  onDestroy(() => player.dispose());
  $effect(() => {
    const want = Boolean(values.running);
    untrack(() => {
      if (want && !player.running) player.start();
      else if (!want && player.running) player.stop();
    });
  });

  const angle = $derived(from + delta * fn(player.progress));

  // The dial: angle 0 points up, positive turns clockwise (Qt and CSS agree on screen).
  const C = 95, R = 70;
  const pt = (deg: number, r: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return `${(C + r * Math.cos(a)).toFixed(1)},${(C + r * Math.sin(a)).toFixed(1)}`;
  };
  // The path the needle will travel; a spiral when it turns more than once.
  const path = $derived.by(() => {
    const n = Math.max(2, Math.ceil(Math.abs(delta) / 3));
    const pts: string[] = [];
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      pts.push(pt(from + delta * k, R + 10 - (Math.abs(delta) * k * 7) / 360));
    }
    return pts.join(' ');
  });
  const arrow = $derived.by(() => {
    const end = from + delta;
    const r = R + 10 - (Math.abs(delta) * 7) / 360;
    const s = Math.sign(delta) || 1;
    return `${pt(end - s * 8, r - 5)} ${pt(end, r)} ${pt(end - s * 8, r + 5)}`;
  });
  const words = $derived(
    delta === 0 ? 'stays put' : `turns ${Math.abs(delta).toFixed(0)}° ${delta > 0 ? 'clockwise' : 'counter-clockwise'}`,
  );
  const why = $derived.by(() => {
    switch (dir) {
      case 'Clockwise':
        return 'always clockwise, wrapping round if it has to';
      case 'Counterclockwise':
        return 'always counter-clockwise, wrapping round if it has to';
      case 'Shortest':
        return 'whichever way is shorter: never more than 180°';
      default:
        return `just the numbers: to − from = ${(to - from).toFixed(0)}`;
    }
  });
  const n360 = (d: number) => (((d % 360) + 360) % 360).toFixed(0);
</script>

<div class="an">
  <div class="an-scene tall dialwrap">
    <svg viewBox="0 0 190 190" class="dial" role="img" aria-label="Rotation dial">
      <circle cx={C} cy={C} r={R} class="face" />
      {#each Array(12) as _, i}
        <line x1={pt(i * 30, R - 6).split(',')[0]} y1={pt(i * 30, R - 6).split(',')[1]} x2={pt(i * 30, R).split(',')[0]} y2={pt(i * 30, R).split(',')[1]} class="tick" />
      {/each}
      <text x={C} y={C - R - 6} class="deg">0°</text>
      <text x={C + R + 4} y={C + 3} class="deg start">90</text>
      <text x={C} y={C + R + 13} class="deg">180</text>
      <text x={C - R - 4} y={C + 3} class="deg end">270</text>
      <polyline points={path} class="route" />
      <polyline points={arrow} class="route head" />
      <line x1={C} y1={C} x2={pt(from, R - 10).split(',')[0]} y2={pt(from, R - 10).split(',')[1]} class="ghost" />
      <line x1={C} y1={C} x2={pt(to, R - 10).split(',')[0]} y2={pt(to, R - 10).split(',')[1]} class="ghost to" />
      <g style="transform: rotate({angle}deg); transform-origin: {C}px {C}px">
        <polygon points="{C - 6},{C} {C},{C - 58} {C + 6},{C}" class="needle" />
        <polygon points="{C - 6},{C} {C},{C + 16} {C + 6},{C}" class="tail" />
      </g>
      <circle cx={C} cy={C} r="6" class="hub" />
    </svg>
    <div class="legend">
      <span class="an-tag rel">needle.rotation = <b style="color:#41cd52">{angle.toFixed(0)}°</b> <span class="dim">(looks like {n360(angle)}°)</span></span>
      <span class="an-tag rel"><span class="dash"></span> from {from}° &nbsp; <span class="dash to"></span> to {to}°</span>
      <span class="an-tag rel"><span style="color:#f5b544">⟶</span> the route it will take</span>
    </div>
  </div>

  <div class="an-strip">
    <EasingGraph {fn} t={player.progress} label={String(values['easing.type'])} />
    <div class="an-side">
      <div class="an-read">
        direction: <b>RotationAnimation.{dir}</b><br />
        {why}<br />
        so from {from}° to {to}° it <b class="hl">{words}</b>
      </div>
      <Transport {player} />
    </div>
  </div>
</div>

<style>
  .dialwrap { display: flex; align-items: center; justify-content: center; gap: 18px; padding: 8px; }
  .dial { height: 100%; max-height: 214px; flex: none; }
  .legend { display: flex; flex-direction: column; gap: 6px; }
  .rel { position: relative; }
  .dim { opacity: 0.7; }
  .face { fill: color-mix(in srgb, var(--q-text) 4%, transparent); stroke: color-mix(in srgb, var(--q-text) 22%, transparent); stroke-width: 1.5; }
  .tick { stroke: color-mix(in srgb, var(--q-text) 35%, transparent); stroke-width: 1.5; }
  .deg { font: 600 9px var(--mono); fill: var(--q-text-dim); text-anchor: middle; }
  .deg.start { text-anchor: start; }
  .deg.end { text-anchor: end; }
  .route { fill: none; stroke: #f5b544; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; opacity: 0.85; }
  .ghost { stroke: color-mix(in srgb, var(--q-text) 40%, transparent); stroke-width: 2; stroke-dasharray: 3 3; }
  .ghost.to { stroke: #5aa8ff; }
  .needle { fill: #41cd52; }
  .tail { fill: color-mix(in srgb, var(--q-text) 45%, transparent); }
  .hub { fill: var(--q-window); stroke: #41cd52; stroke-width: 2; }
  .dash { display: inline-block; width: 14px; border-top: 2px dashed color-mix(in srgb, var(--q-text) 40%, transparent); vertical-align: middle; }
  .dash.to { border-color: #5aa8ff; }
</style>
