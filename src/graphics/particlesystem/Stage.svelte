<script lang="ts">
  import { onMount } from 'svelte';
  import type { StageProps } from '../types';
  import { localPoint, rgba } from '../util';
  import { GEO, BG } from './demo.ts';

  // A small particle simulation that follows QtQuick.Particles' rules: Emitter (rate, burst,
  // lifeSpan, size → endSize, AngleDirection), Gravity, Wander, Turbulence and ImageParticle
  // (color + colorVariation, alpha, rotation, entryEffect).
  let { values = $bindable(), stats = $bindable(), emit, preset }: StageProps = $props();

  interface P {
    x: number; y: number; vx: number; vy: number; age: number; life: number;
    s0: number; s1: number; rot: number; spin: number; color: string; phase: number;
  }

  let cv: HTMLCanvasElement;
  let ps: P[] = [];
  let alive = $state(0);
  let emitted = $state(0);
  let fps = $state(0);
  let pointer: { x: number; y: number } | null = null;
  let t = 0;
  let pressed = $state(false);
  const g = GEO[preset];

  const rand = (v: number) => (Math.random() * 2 - 1) * v;
  const hex = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 255).toString(16).padStart(2, '0');

  function particleColor(): string {
    // colorVariation: each channel varies by up to ± variation.
    const [r, gg, b] = rgba(String(values.color));
    const cv = Number(values.colorVariation);
    const q = (x: number) => Math.round(x * 15) / 15; // a limited palette keeps the sprite cache small
    return '#' + hex(q(r + rand(cv))) + hex(q(gg + rand(cv))) + hex(q(b + rand(cv)));
  }

  function emitterPos() {
    if (preset === 'trail') {
      if (pointer) return { x: pointer.x, y: pointer.y, w: 1, h: 1 };
      return { x: 320 + 220 * Math.cos(t), y: 200 + 120 * Math.sin(2 * t), w: 1, h: 1 };
    }
    return { x: g.x, y: g.y, w: g.w, h: g.h };
  }

  function spawn(n: number, at?: { x: number; y: number }) {
    const e = emitterPos();
    for (let i = 0; i < n; i++) {
      const a = ((Number(values.angle) + rand(Number(values.angleVariation))) * Math.PI) / 180;
      const m = Math.max(0, Number(values.magnitude) + rand(Number(values.magnitudeVariation)));
      const sv = rand(Number(values.sizeVariation));
      const s0 = Math.max(0, Number(values.size) + sv);
      const end = Number(values.endSize);
      ps.push({
        x: at ? at.x : e.x + Math.random() * e.w,
        y: at ? at.y : e.y + Math.random() * e.h,
        vx: Math.cos(a) * m, vy: Math.sin(a) * m,
        age: 0,
        life: Math.max(0.05, (Number(values.lifeSpan) + rand(Number(values.lifeSpanVariation))) / 1000),
        s0, s1: end < 0 ? s0 : Math.max(0, end + sv),
        rot: rand(Number(values.rotationVariation)),
        spin: rand(Number(values.rotationVelocityVariation)),
        color: particleColor(),
        phase: Math.random() * 1000,
      });
    }
    emitted += n;
  }

  /** Emitter.burst(count) */
  function burst(n: number, at?: { x: number; y: number }) {
    spawn(n, at);
    emit(`emitter.burst(${n})`);
  }

  // ---------- sprites like the built-in particleresources images ----------
  const cache = new Map<string, HTMLCanvasElement>();
  function sprite(kind: string, color: string) {
    const key = kind + color;
    let s = cache.get(key);
    if (s) return s;
    s = document.createElement('canvas');
    s.width = s.height = 64;
    const c = s.getContext('2d')!;
    const [r, gg, b] = rgba(color).map((x) => Math.round(x * 255));
    if (kind === 'star') {
      // a four-point sparkle
      const grad = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, `rgba(${r},${gg},${b},1)`);
      grad.addColorStop(0.2, `rgba(${r},${gg},${b},.5)`);
      grad.addColorStop(1, `rgba(${r},${gg},${b},0)`);
      c.fillStyle = grad;
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4, rad = i % 2 ? 4.5 : 30;
        c.lineTo(32 + Math.cos(a) * rad, 32 + Math.sin(a) * rad);
      }
      c.fill();
    } else {
      const soft = kind === 'fuzzydot';
      const grad = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, `rgba(${r},${gg},${b},1)`);
      grad.addColorStop(soft ? 0.1 : 0.2, `rgba(${r},${gg},${b},${soft ? 0.7 : 0.85})`);
      grad.addColorStop(soft ? 0.6 : 0.5, `rgba(${r},${gg},${b},.25)`);
      grad.addColorStop(1, `rgba(${r},${gg},${b},0)`);
      c.fillStyle = grad;
      c.fillRect(0, 0, 64, 64);
    }
    cache.set(key, s);
    return s;
  }

  // Smooth pseudo-noise for Turbulence.
  const field = (x: number, y: number, tt: number) =>
    Math.sin(x * 0.021 + tt * 1.3) + Math.sin(y * 0.017 - tt * 0.9) + Math.sin((x + y) * 0.013 + tt * 0.7);

  onMount(() => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = 640 * dpr;
    cv.height = 400 * dpr;
    const ctx = cv.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (preset === 'confetti') burst(300); // Component.onCompleted: emitter.burst(300)

    let raf = 0, last = performance.now(), acc = 0, frames = 0, fpsAt = last;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const running = values.running !== false;
      if (running) {
        t += (dt / 6) * Math.PI * 2; // NumberAnimation on t, 6 s per loop
        if (preset !== 'like' && preset !== 'confetti') {
          acc += Number(values.emitRate) * dt;
          const n = Math.floor(acc);
          acc -= n;
          if (n) spawn(n);
        }
        const grav = Number(values.gravity ?? 0);
        const turb = preset === 'fire' ? Number(values.turbulence ?? 0) : 0;
        const wander = preset === 'snow' ? Number(values.wander ?? 0) : 0;
        for (const p of ps) {
          p.age += dt;
          p.vy += grav * dt;
          if (turb) {
            const f = field(p.x, p.y, now / 1000);
            p.vx += Math.cos(f * 2.1) * turb * 6 * dt;
            p.vy += Math.sin(f * 1.7) * turb * 3 * dt;
          }
          if (wander) p.vx += ((Math.sin(now / 900 + p.phase) * wander) - p.vx) * Math.min(1, dt * 1.5);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.spin * dt;
        }
        ps = ps.filter((p) => p.age < p.life);
      }

      ctx.fillStyle = BG[preset];
      ctx.fillRect(0, 0, 640, 400);
      if (preset === 'fire') {
        ctx.fillStyle = '#3a2618';
        ctx.beginPath();
        ctx.roundRect(270, 342, 100, 14, 7);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'lighter';
      const kind = String(values.image);
      const baseAlpha = Number(values.alpha);
      const fx = String(values.entryEffect);
      for (const p of ps) {
        const k = p.age / p.life;
        let size = p.s0 + (p.s1 - p.s0) * k;
        let a = baseAlpha;
        if (fx === 'Fade') a *= Math.min(1, k / 0.1, (1 - k) / 0.1);
        if (fx === 'Scale') size *= Math.min(1, k / 0.1, (1 - k) / 0.1);
        if (size < 0.3 || a <= 0) continue;
        ctx.globalAlpha = Math.min(1, a);
        const img = sprite(kind, p.color);
        if (p.rot) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rot * Math.PI) / 180);
          ctx.drawImage(img, -size / 2, -size / 2, size, size);
          ctx.restore();
        } else ctx.drawImage(img, p.x - size / 2, p.y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';

      alive = ps.length;
      frames++;
      if (now - fpsAt > 500) { fps = Math.round((frames * 1000) / (now - fpsAt)); frames = 0; fpsAt = now; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  });

  $effect(() => {
    const steady = Math.round((Number(values.emitRate) * Number(values.lifeSpan)) / 1000);
    stats = {
      alive,
      ...(preset !== 'like' && preset !== 'confetti' ? { 'expected ≈ emitRate × lifeSpan / 1000': steady } : {}),
      'emitted in total': emitted,
      'frames / s': fps,
    };
  });

  function move(e: PointerEvent) {
    if (preset === 'trail') pointer = localPoint(e, cv);
  }
  function leave() {
    pointer = null;
  }
</script>

<div class="stage" style:background={BG[preset]}>
  <canvas bind:this={cv} onpointermove={move} onpointerleave={leave}></canvas>
  {#if preset === 'like'}
    <button class="heart" class:down={pressed} onpointerdown={() => (pressed = true)} onpointerup={() => { pressed = false; burst(40); }} onpointerleave={() => (pressed = false)} aria-label="Like">&#x2665;</button>
  {:else if preset === 'confetti'}
    <button class="celebrate" onclick={() => burst(300)}>Celebrate!</button>
  {/if}
  {#if values.running === false}<div class="paused">running: false</div>{/if}
</div>

<style>
  .stage { position: relative; width: 640px; height: 400px; overflow: hidden; }
  canvas { position: absolute; inset: 0; width: 640px; height: 400px; }
  .heart {
    position: absolute; left: 278px; top: 158px; width: 84px; height: 84px; border-radius: 50%; border: none;
    background: #2a1d26; color: #ff4d6d; font-size: 44px; line-height: 1; cursor: pointer; transition: transform .12s;
  }
  .heart.down { background: #3a2030; transform: scale(0.94); }
  .celebrate {
    position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
    font: 600 15px 'Segoe UI', system-ui, sans-serif; padding: 9px 18px; border-radius: 8px; border: 1px solid #c8ced6;
    background: #f2f4f7; color: #1d2530; cursor: pointer;
  }
  .paused { position: absolute; right: 12px; top: 10px; font: 12px var(--mono); color: var(--amber); }
</style>
