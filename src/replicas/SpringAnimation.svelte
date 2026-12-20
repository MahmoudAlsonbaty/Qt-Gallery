<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { Values } from '../lib/types';
  import { stepSpring, springCurve, type SpringParams, type SpringState } from '../anim/spring';
  import '../anim/anim.css';

  let { values = $bindable(), emit = () => {} }: { values: Values; emit?: (s: string, a?: string) => void } = $props();

  const params = $derived<SpringParams>({
    spring: Number(values.spring),
    damping: Number(values.damping),
    mass: Number(values.mass),
    epsilon: Number(values.epsilon),
    velocity: Number(values.velocity),
    modulus: 0,
  });

  let w = $state(470);
  const H = 230;
  const R = 22; // ball radius
  let target = $state({ x: 120, y: 115 });
  let ball = $state({ x: 120, y: 115 });
  const sx: SpringState = { value: 120, velocity: 0, to: 120 };
  const sy: SpringState = { value: 115, velocity: 0, to: 115 };
  let speed = $state(0);
  let running = $state(false);
  let raf = 0;
  let last = 0;
  let carry = 0;
  let trail: { x: number; y: number }[] = $state([]);
  const slow = $derived(Number(values.slowmo ?? 1));

  function moveTo(x: number, y: number) {
    target = { x: Math.max(R, Math.min(w - R, x)), y: Math.max(R, Math.min(H - R, y)) };
    sx.to = target.x;
    sy.to = target.y;
    if (!running) {
      running = true;
      emit('started');
      last = performance.now();
      carry = 0;
      raf = requestAnimationFrame(tick);
    }
  }

  function tick(now: number) {
    // Qt steps the spring in whole 16 ms chunks and carries the remainder to the next frame.
    carry += Math.min(100, now - last) * slow;
    last = now;
    const steps = Math.floor(carry / 16);
    carry -= steps * 16;
    let done = true;
    if (steps > 0) {
      const dx = stepSpring(sx, params, steps * 16);
      const dy = stepSpring(sy, params, steps * 16);
      done = dx && dy;
      ball = { x: sx.value, y: sy.value };
      speed = Math.hypot(sx.velocity, sy.velocity);
      trail = [...trail.slice(-26), { x: sx.value, y: sy.value }];
    } else done = false;
    if (done) {
      running = false;
      speed = 0;
      emit('stopped');
      setTimeout(() => (trail = []), 300);
      return;
    }
    raf = requestAnimationFrame(tick);
  }
  onDestroy(() => {
    if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(raf);
  });

  let dragging = false;
  function pointer(e: PointerEvent, kind: 'down' | 'move' | 'up') {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (kind === 'down') {
      dragging = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    if (kind === 'up') dragging = false;
    if (kind === 'down' || (kind === 'move' && dragging)) moveTo(e.clientX - r.left, e.clientY - r.top);
  }

  // The response curve: how x travels from 0 to 100 after a single jump of the target.
  const curve = $derived(springCurve(params, 0, 100, 3000));
  const GW = 180, GH = 130, P = 10;
  const tMax = $derived(Math.max(500, curve[curve.length - 1].t));
  const vMin = $derived(Math.min(0, ...curve.map((p) => p.v)));
  const vMax = $derived(Math.max(100, ...curve.map((p) => p.v)));
  const gx = (t: number) => P + (t / tMax) * (GW - 2 * P);
  const gy = (v: number) => GH - P - ((v - vMin) / (vMax - vMin || 1)) * (GH - 2 * P);
  const path = $derived(curve.map((p, i) => `${i ? 'L' : 'M'}${gx(p.t).toFixed(1)},${gy(p.v).toFixed(1)}`).join(''));
  const settled = $derived(curve.length * 16 < 3000);
  const overshoot = $derived(Math.max(0, Math.max(...curve.map((p) => p.v)) - 100));
</script>

<div class="an">
  <div
    class="an-scene tall area"
    bind:clientWidth={w}
    onpointerdown={(e) => pointer(e, 'down')}
    onpointermove={(e) => pointer(e, 'move')}
    onpointerup={(e) => pointer(e, 'up')}
    role="application"
    aria-label="Click or drag to move the target"
  >
    {#each trail as p, i}
      <i class="trail" style:left="{p.x}px" style:top="{p.y}px" style:opacity={(i / trail.length) * 0.35}></i>
    {/each}
    <svg class="link" width="100%" height="100%"><line x1={ball.x} y1={ball.y} x2={target.x} y2={target.y} /></svg>
    <div class="target" style:left="{target.x}px" style:top="{target.y}px"></div>
    <div class="ball" style:left="{ball.x}px" style:top="{ball.y}px"></div>
    <span class="an-tag" style="left:8px; top:8px">click or drag anywhere</span>
  </div>

  <div class="an-strip">
    <svg viewBox="0 0 {GW} {GH}" width={GW} height={GH} class="graph" role="img" aria-label="Spring response curve">
      <line class="ref" x1={P} x2={GW - P} y1={gy(100)} y2={gy(100)} />
      <line class="ref" x1={P} x2={GW - P} y1={gy(0)} y2={gy(0)} />
      <path d={path} class="curve" />
      <text x={P} y={gy(100) - 3} class="lbl">to</text>
      <text x={GW - P} y={GH - 1} class="lbl end">{Math.round(tMax)} ms →</text>
      <text x={GW - P} y={11} class="lbl end name">one jump of the target</text>
    </svg>
    <div class="an-side">
      <div class="an-read">
        speed <b class="hl">{Math.round(speed)}</b> px/s · {running ? 'moving' : 'at rest'}<br />
        overshoot <b>{overshoot.toFixed(0)}%</b> of the distance<br />
        settles in <b>{settled ? `${curve.length * 16} ms` : 'more than 3 s'}</b>
        {#if params.spring === 0}<br /><span class="hl">spring is 0: {params.velocity > 0 ? 'moves at a constant velocity' : 'jumps straight to the target'}</span>{/if}
      </div>
      <div class="kick">
        <button class="an-btn go" onclick={() => moveTo(target.x < w / 2 ? w - 60 : 60, H / 2)}>Jump target</button>
        <button class="an-btn" onclick={() => moveTo(40 + Math.random() * (w - 80), 40 + Math.random() * (H - 80))}>Random</button>
      </div>
    </div>
  </div>
</div>

<style>
  .area { cursor: crosshair; touch-action: none; }
  .ball, .target, .trail { position: absolute; transform: translate(-50%, -50%); pointer-events: none; }
  .ball { width: 44px; height: 44px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #8af097, #2fa83e); box-shadow: 0 8px 20px -6px rgba(47, 168, 62, 0.8); }
  .target { width: 26px; height: 26px; border-radius: 50%; border: 2px dashed color-mix(in srgb, var(--q-text) 45%, transparent); }
  .trail { width: 10px; height: 10px; border-radius: 50%; background: #41cd52; }
  .link { position: absolute; inset: 0; pointer-events: none; }
  .link line { stroke: color-mix(in srgb, var(--q-text) 25%, transparent); stroke-dasharray: 3 4; }
  .kick { display: flex; gap: 6px; }
  .graph { display: block; overflow: visible; flex: none; }
  .ref { stroke: color-mix(in srgb, var(--q-text) 14%, transparent); }
  .curve { fill: none; stroke: #41cd52; stroke-width: 2.2; }
  .lbl { font: 9.5px var(--mono); fill: var(--q-text-dim); }
  .end { text-anchor: end; }
  .name { fill: var(--q-text); font-weight: 600; }
</style>
