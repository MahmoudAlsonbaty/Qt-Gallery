<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import type { Values } from '../lib/types';
  import { easing, lerp } from '../anim/easing';
  import { stepSpring, type SpringState } from '../anim/spring';
  import '../anim/anim.css';

  let { values = $bindable(), emit = () => {} }: { values: Values; emit?: (s: string, a?: string) => void } = $props();

  const prop = $derived(String(values.property ?? 'x'));
  const enabled = $derived(values.enabled !== false);
  const kind = $derived(String(values.animation ?? 'NumberAnimation'));
  const fn = $derived(easing(String(values.curve ?? 'OutCubic')));

  // Each property: its range, and how a click in the scene picks a new value.
  const R: Record<string, { min: number; max: number; start: number }> = {
    x: { min: 0, max: 400, start: 60 },
    rotation: { min: -180, max: 180, start: 0 },
    opacity: { min: 0, max: 1, start: 1 },
  };
  const r = $derived(R[prop] ?? R.x);

  let value = $state(60);
  let target = $state(60);
  let running = $state(false);
  let w = $state(470);
  const H = 170;

  // Animation state for NumberAnimation (restart from current value) and SpringAnimation (keeps velocity).
  let from = 60, t0 = 0, raf = 0, last = 0, carry = 0;
  const spring: SpringState = { value: 60, velocity: 0, to: 60 };

  // A trace of the value over the last 3 seconds, to make restarts visible.
  let trace: { t: number; v: number; tgt: number }[] = $state([]);
  let marks: number[] = $state([]);
  let traceRaf = 0;
  const WINDOW = 3000;

  function caf(id: number) {
    if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(id);
  }
  onDestroy(() => {
    caf(raf);
    caf(traceRaf);
  });

  function setTarget(v: number) {
    v = Math.max(r.min, Math.min(r.max, v));
    target = v;
    emit('targetValueChanged', `targetValue: ${v.toFixed(prop === 'opacity' ? 2 : 0)}`);
    marks = [...marks.filter((m) => performance.now() - m < WINDOW), performance.now()];
    ensureTrace();
    if (!enabled) {
      // A disabled Behavior is skipped: the value jumps.
      caf(raf);
      if (running) emit('stopped');
      running = false;
      value = v;
      spring.value = v;
      spring.velocity = 0;
      return;
    }
    if (kind === 'NumberAnimation') {
      // A Behavior restarts its animation from wherever the value is right now.
      from = value;
      t0 = performance.now();
    } else {
      spring.to = v;
      spring.value = value;
    }
    if (!running) {
      running = true;
      emit('started');
      last = performance.now();
      carry = 0;
    }
    caf(raf);
    raf = requestAnimationFrame(tick);
  }

  function tick(now: number) {
    let done: boolean;
    if (kind === 'NumberAnimation') {
      const d = Number(values.duration);
      const p = d > 0 ? Math.min(1, (now - t0) / d) : 1;
      value = lerp(from, target, fn(p));
      done = p >= 1;
    } else {
      carry += Math.min(100, now - last);
      last = now;
      const steps = Math.floor(carry / 16);
      carry -= steps * 16;
      done = stepSpring(spring, { spring: Number(values.spring), damping: Number(values.damping), mass: 1, epsilon: prop === 'opacity' ? 0.001 : 0.25, velocity: 0, modulus: 0 }, steps * 16);
      value = spring.value;
    }
    if (done) {
      running = false;
      emit('stopped');
      return;
    }
    raf = requestAnimationFrame(tick);
  }

  function ensureTrace() {
    caf(traceRaf);
    const loop = () => {
      const now = performance.now();
      trace = [...trace.filter((s) => now - s.t < WINDOW), { t: now, v: value, tgt: target }];
      if (running || now - (marks[marks.length - 1] ?? 0) < WINDOW) traceRaf = requestAnimationFrame(loop);
    };
    traceRaf = requestAnimationFrame(loop);
  }

  // Switching property resets the scene.
  let lastProp = untrack(() => prop);
  $effect(() => {
    const p = prop;
    if (p === lastProp) return;
    lastProp = p;
    untrack(() => {
      caf(raf);
      running = false;
      value = target = spring.value = spring.to = R[p].start;
      spring.velocity = 0;
      trace = [];
      marks = [];
    });
  });

  function click(e: MouseEvent) {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const fx = (e.clientX - rect.left) / rect.width;
    if (prop === 'x') setTarget(((e.clientX - rect.left - 28) / (rect.width - 56)) * 400);
    else if (prop === 'rotation') {
      const a = (Math.atan2(e.clientY - rect.top - H / 2, e.clientX - rect.left - rect.width / 2) * 180) / Math.PI;
      setTarget(a);
    } else setTarget(fx);
  }

  async function burst() {
    // Three new targets in quick succession: the interesting case for a Behavior.
    const pts = prop === 'x' ? [360, 40, 300] : prop === 'rotation' ? [150, -120, 60] : [0.1, 0.9, 0.3];
    for (const p of pts) {
      setTarget(p);
      await new Promise((res) => setTimeout(res, 220));
    }
  }

  const box = $derived.by(() => {
    const base = 'top:57px;';
    if (prop === 'x') return `${base} left:calc((100% - 56px) * ${value / 400})`;
    if (prop === 'rotation') return `${base} left:calc(50% - 28px); transform:rotate(${value}deg)`;
    return `${base} left:calc(50% - 28px); opacity:${Math.max(0, Math.min(1, value))}`;
  });
  const fmt = (n: number) => (prop === 'opacity' ? n.toFixed(2) : n.toFixed(0));

  // Trace plot
  const TW = 200, TH = 110, P = 8;
  const now = $derived(trace.length ? trace[trace.length - 1].t : 0);
  const tx = (t: number) => P + (1 - (now - t) / WINDOW) * (TW - 2 * P);
  const ty = $derived((v: number) => TH - P - ((v - r.min) / (r.max - r.min)) * (TH - 2 * P));
  const vpath = $derived(trace.map((s, i) => `${i ? 'L' : 'M'}${tx(s.t).toFixed(1)},${ty(s.v).toFixed(1)}`).join(''));
  const tpath = $derived(trace.map((s, i) => `${i ? 'L' : 'M'}${tx(s.t).toFixed(1)},${ty(s.tgt).toFixed(1)}`).join(''));
</script>

<div class="an">
  <div class="an-scene area" bind:clientWidth={w} onclick={click} role="presentation">
    {#if prop === 'x'}
      <div class="an-ghost" style="top:57px; left:calc((100% - 56px) * {target / 400})">target</div>
    {/if}
    <div class="an-box" style={box}>box</div>
    <span class="an-tag" style="left:8px; top:8px">click anywhere to set box.{prop} · now <b style="color:#41cd52">{fmt(value)}</b></span>
    {#if !enabled}<span class="an-tag off" style="right:8px; top:8px">enabled: false → it jumps</span>{/if}
  </div>

  <div class="an-strip">
    <svg viewBox="0 0 {TW} {TH}" width={TW} height={TH} class="trace" role="img" aria-label="Value over the last 3 seconds">
      <rect x="0" y="0" width={TW} height={TH} rx="8" class="bg" />
      <path d={tpath} class="tgt" />
      <path d={vpath} class="val" />
      {#each marks as m}
        {#if now - m < WINDOW}<line class="mark" x1={tx(m)} x2={tx(m)} y1={P} y2={TH - P} />{/if}
      {/each}
      <text x={TW - P} y={TH - P - 2} class="lbl end">last 3 s</text>
      <text x={P + 2} y={P + 9} class="lbl">box.{prop}</text>
    </svg>
    <div class="an-side">
      <div class="an-read">
        <span class="hl">━</span> value &nbsp; <span style="opacity:.6">┅</span> target &nbsp; <span style="color:#f5b544">│</span> new target<br />
        {#if kind === 'NumberAnimation'}
          Each new target <b>restarts</b> the animation from the current value, with full duration and zero speed.
        {:else}
          The spring <b>keeps its speed</b> when the target moves, so the line bends instead of kinking.
        {/if}
      </div>
      <div class="row">
        <button class="an-btn go" onclick={burst}>Change it 3× fast</button>
        <button class="an-btn" onclick={() => setTarget(prop === 'x' ? (target > 200 ? 40 : 360) : prop === 'rotation' ? (target > 0 ? -90 : 90) : target > 0.5 ? 0.15 : 1)}>Toggle</button>
      </div>
    </div>
  </div>
</div>

<style>
  .area { cursor: pointer; }
  .off { color: #f5b544; }
  .row { display: flex; gap: 6px; flex-wrap: wrap; }
  .trace { display: block; flex: none; }
  .bg { fill: color-mix(in srgb, var(--q-text) 4%, transparent); }
  .val { fill: none; stroke: #41cd52; stroke-width: 2; }
  .tgt { fill: none; stroke: color-mix(in srgb, var(--q-text) 40%, transparent); stroke-dasharray: 3 3; }
  .mark { stroke: #f5b544; stroke-width: 1; opacity: 0.7; }
  .lbl { font: 9.5px var(--mono); fill: var(--q-text-dim); }
  .end { text-anchor: end; }
</style>
