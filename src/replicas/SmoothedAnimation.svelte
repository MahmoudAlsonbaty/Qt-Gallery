<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { Values } from '../lib/types';
  import { retarget, smoothedState, speedOf, stepSmoothed, type SmoothedParams, type ReversingMode } from '../anim/smoothed';
  import '../anim/anim.css';

  let { values = $bindable() }: { values: Values; emit?: (s: string, a?: string) => void } = $props();

  const params = $derived<SmoothedParams>({
    velocity: Number(values.velocity),
    duration: Number(values.duration),
    maximumEasingTime: Number(values.maximumEasingTime),
    reversingMode: String(values.reversingMode ?? 'Eased') as ReversingMode,
  });
  const follow = $derived(Boolean(values.follow));

  // Two independent SmoothedAnimations, one per axis, like `Behavior on x` + `Behavior on y`.
  const sx = smoothedState(60);
  const sy = smoothedState(100);
  let x = $state(60), y = $state(100);
  let tx = $state(60), ty = $state(100);
  let vx = $state(0), vy = $state(0), peak = $state(0);
  let raf = 0, last = 0;

  const caf = (id: number) => {
    if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(id);
  };

  // Speed trace over the last 3 s.
  const WINDOW = 3000;
  let trace: { t: number; vx: number; vy: number }[] = $state([]);
  let marks: number[] = $state([]);

  function setTarget(nx: number, ny: number, mark = true) {
    tx = nx;
    ty = ny;
    retarget(sx, nx, params);
    retarget(sy, ny, params);
    x = sx.value;
    y = sy.value;
    if (mark) marks = [...marks.filter((m) => performance.now() - m < WINDOW), performance.now()];
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }

  function tick(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    stepSmoothed(sx, dt);
    stepSmoothed(sy, dt);
    x = sx.value;
    y = sy.value;
    vx = speedOf(sx);
    vy = speedOf(sy);
    peak = Math.max(peak, Math.abs(vx), Math.abs(vy));
    trace = [...trace.filter((s) => now - s.t < WINDOW), { t: now, vx: Math.abs(vx), vy: Math.abs(vy) }];
    const busy = sx.running || sy.running || now - (marks[marks.length - 1] ?? 0) < WINDOW;
    raf = busy ? requestAnimationFrame(tick) : 0;
  }
  onDestroy(() => caf(raf));

  const pos = (e: PointerEvent | MouseEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return [Math.max(12, Math.min(r.width - 12, e.clientX - r.left)), Math.max(12, Math.min(r.height - 12, e.clientY - r.top))];
  };
  function click(e: MouseEvent) {
    if (follow) return;
    peak = 0;
    const [a, b] = pos(e);
    setTarget(a, b);
  }
  let lastMove = 0;
  function move(e: PointerEvent) {
    if (!follow) return;
    const now = performance.now();
    const [a, b] = pos(e);
    setTarget(a, b, now - lastMove > 400);
    lastMove = now;
  }
  let w = $state(500);
  function bounce() {
    peak = 0;
    setTarget(tx < w / 2 ? w - 60 : 60, ty);
  }
  async function reverse() {
    // Send it one way, then change its mind half way: the case reversingMode is for.
    peak = 0;
    setTarget(w - 50, 115);
    await new Promise((r) => setTimeout(r, 700));
    setTarget(50, 115);
  }

  // Speed plot
  const TW = 210, TH = 110, P = 8;
  const vmax = $derived(Math.max(2.2 * params.velocity, peak * 1.1, 50));
  const now = $derived(trace.length ? trace[trace.length - 1].t : 0);
  const px = (t: number) => P + (1 - (now - t) / WINDOW) * (TW - 2 * P);
  const py = $derived((v: number) => TH - P - (v / vmax) * (TH - 2 * P));
  const line = (k: 'vx' | 'vy') => trace.map((s, i) => `${i ? 'L' : 'M'}${px(s.t).toFixed(1)},${py(s[k]).toFixed(1)}`).join('');
  const lx = $derived(line('vx'));
  const ly = $derived(line('vy'));
</script>

<div class="an">
  <div
    class="an-scene tall area"
    class:follow
    bind:clientWidth={w}
    onclick={click}
    onpointermove={move}
    role="presentation"
  >
    <div class="target" style="left:{tx}px; top:{ty}px"></div>
    <div class="dot" style="left:{x}px; top:{y}px"></div>
    <span class="an-tag" style="left:8px; top:8px">
      {follow ? 'move the pointer over the scene' : 'click anywhere to move the target'}
    </span>
  </div>

  <div class="an-strip">
    <svg viewBox="0 0 {TW} {TH}" width={TW} height={TH} class="trace" role="img" aria-label="Speed over the last 3 seconds">
      <rect x="0" y="0" width={TW} height={TH} rx="8" class="bg" />
      {#if params.velocity > 0}
        <line x1={P} x2={TW - P} y1={py(params.velocity)} y2={py(params.velocity)} class="ref" />
        <text x={TW - P} y={py(params.velocity) - 3} class="lbl end">velocity</text>
        <line x1={P} x2={TW - P} y1={py(2 * params.velocity)} y2={py(2 * params.velocity)} class="ref two" />
        <text x={TW - P} y={py(2 * params.velocity) - 3} class="lbl end">2 × velocity</text>
      {/if}
      {#each marks as m}
        {#if now - m < WINDOW}<line class="mark" x1={px(m)} x2={px(m)} y1={P} y2={TH - P} />{/if}
      {/each}
      <path d={ly} class="vy" />
      <path d={lx} class="vx" />
      <text x={P + 2} y={TH - P - 3} class="lbl">speed, last 3 s</text>
    </svg>
    <div class="an-side">
      <div class="an-read">
        speed x <b class="hl">{Math.abs(vx).toFixed(0)}</b> · y <b style="color:#5aa8ff">{Math.abs(vy).toFixed(0)}</b> px/s · peak <b>{peak.toFixed(0)}</b><br />
        {#if params.maximumEasingTime === 0}
          maximumEasingTime 0: constant speed, no easing.
        {:else if params.maximumEasingTime > 0}
          a trapezoid: at most {params.maximumEasingTime} ms speeding up, then cruising.
        {:else}
          a triangle: speeds up, slows down. <b>velocity</b> is the average, the peak is ≈ 2×.
        {/if}
      </div>
      <div class="row">
        <button class="an-btn go" onclick={bounce}>Send it across</button>
        <button class="an-btn" onclick={reverse}>Change its mind</button>
      </div>
    </div>
  </div>
</div>

<style>
  .area { cursor: crosshair; touch-action: none; }
  .target {
    position: absolute; width: 30px; height: 30px; margin: -15px 0 0 -15px; border-radius: 50%;
    border: 1.5px dashed color-mix(in srgb, var(--q-text) 45%, transparent); pointer-events: none;
  }
  .dot {
    position: absolute; width: 22px; height: 22px; margin: -11px 0 0 -11px; border-radius: 50%; pointer-events: none;
    background: radial-gradient(circle at 35% 35%, #7be889, #2fa83e); box-shadow: 0 4px 14px -3px rgba(47, 168, 62, 0.8);
  }
  .row { display: flex; gap: 6px; flex-wrap: wrap; }
  .trace { display: block; flex: none; }
  .bg { fill: color-mix(in srgb, var(--q-text) 4%, transparent); }
  .vx { fill: none; stroke: #41cd52; stroke-width: 2; }
  .vy { fill: none; stroke: #5aa8ff; stroke-width: 1.5; opacity: 0.8; }
  .ref { stroke: color-mix(in srgb, var(--q-text) 40%, transparent); stroke-dasharray: 3 3; }
  .ref.two { opacity: 0.5; }
  .mark { stroke: #f5b544; stroke-width: 1; opacity: 0.7; }
  .lbl { font: 9.5px var(--mono); fill: var(--q-text-dim); }
  .end { text-anchor: end; }
</style>
