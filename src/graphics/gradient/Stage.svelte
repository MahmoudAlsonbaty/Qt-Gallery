<script lang="ts">
  import { onMount } from 'svelte';
  import type { StageProps } from '../types';
  import { css, drag } from '../util';
  import { AREAS, type Stop } from './demo.ts';

  let { values = $bindable(), stats = $bindable(), emit, guides, preset }: StageProps = $props();

  let svg: SVGSVGElement;
  let cv: HTMLCanvasElement | undefined = $state();
  const a = AREAS[preset];
  const kind = $derived(String(values.kind));
  const stops = $derived([...(values.stops as Stop[])].sort((p, q) => p.position - q.position));
  let spin = $state(0);

  const cssStops = $derived(stops.map((s) => `${css(s.color)} ${+(s.position * 100).toFixed(2)}%`).join(', '));
  const rectBg = $derived(`linear-gradient(${values.orientation === 'Horizontal' ? 'to right' : 'to bottom'}, ${cssStops})`);
  const SPREAD: Record<string, string> = { PadSpread: 'pad', RepeatSpread: 'repeat', ReflectSpread: 'reflect' };

  const pathD = $derived.by(() => {
    if (preset === 'spinner') return 'M 420 200 A 100 100 0 1 1 220 200 A 100 100 0 1 1 420 200 Z M 396 200 A 76 76 0 1 1 244 200 A 76 76 0 1 1 396 200 Z';
    if (preset === 'stripes') {
      const r = a.r;
      return `M ${a.x + r} ${a.y} L ${a.x + a.w - r} ${a.y} A ${r} ${r} 0 0 1 ${a.x + a.w - r} ${a.y + a.h} L ${a.x + r} ${a.y + a.h} A ${r} ${r} 0 0 1 ${a.x + r} ${a.y} Z`;
    }
    return 'M 0 0 L 640 0 L 640 400 L 0 400 Z';
  });

  // ConicalGradient: angle in degrees, counter-clockwise from 3 o'clock, and the stops run
  // counter-clockwise too. Canvas conic gradients run clockwise, so the stops are mirrored.
  function drawConical() {
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = 640 * dpr;
    cv.height = 400 * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, 640, 400);
    const angle = values.animate ? spin : Number(values.angle);
    const g = ctx.createConicGradient((-angle * Math.PI) / 180, Number(values.centerX), Number(values.centerY));
    for (const s of [...stops].reverse()) g.addColorStop(1 - s.position, css(s.color));
    ctx.fillStyle = g;
    if (preset === 'spinner') {
      ctx.beginPath();
      ctx.arc(320, 200, 100, 0, Math.PI * 2);
      ctx.arc(320, 200, 76, 0, Math.PI * 2);
      ctx.fill('evenodd');
    } else {
      ctx.fill(new Path2D(pathD));
    }
  }

  onMount(() => {
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      if (values.animate && kind === 'Conical') spin = 360 - (((t - t0) / 1200) * 360) % 360;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  });

  $effect(() => {
    if (kind !== 'Conical') return;
    void [values.centerX, values.centerY, values.angle, values.animate, cssStops, spin, cv];
    drawConical();
  });

  $effect(() => {
    const s: Record<string, string | number> = { stops: stops.length, type: kind === 'Rectangle' ? 'Gradient' : `${kind}Gradient` };
    if (kind === 'Linear') s['gradient line'] = Math.round(Math.hypot(+values.x2! - +values.x1!, +values.y2! - +values.y1!)) + ' px';
    if (kind === 'Conical') s.angle = Math.round(values.animate ? spin : Number(values.angle)) + '°';
    stats = s;
  });

  interface H { kx: string; ky: string; label: string; big?: boolean }
  const handles = $derived<H[]>(
    kind === 'Linear' ? [{ kx: 'x1', ky: 'y1', label: 'x1, y1' }, { kx: 'x2', ky: 'y2', label: 'x2, y2' }]
    : kind === 'Radial' ? [{ kx: 'centerX', ky: 'centerY', label: 'center', big: true }, { kx: 'focalX', ky: 'focalY', label: 'focal' }]
    : kind === 'Conical' ? [{ kx: 'centerX', ky: 'centerY', label: 'center' }]
    : [],
  );
  let active: string | null = $state(null);
  function start(e: PointerEvent, h: H) {
    active = h.label;
    drag(e, svg, (p) => {
      values[h.kx] = Math.round(Math.max(0, Math.min(640, p.x)));
      values[h.ky] = Math.round(Math.max(0, Math.min(400, p.y)));
    }, () => {
      active = null;
      emit('moved ' + h.label, `${values[h.kx]}, ${values[h.ky]}`);
    });
  }
</script>

<div class="stage" class:light={preset === 'button'}>
  {#if preset === 'scrim'}
    <div class="photo">
      <i class="sun"></i><i class="hill1"></i><i class="hill2"></i>
    </div>
  {/if}

  {#if kind === 'Rectangle'}
    <div class="rect" style:left="{a.x}px" style:top="{a.y}px" style:width="{a.w}px" style:height="{a.h}px" style:border-radius="{Number(values.radius)}px" style:background={rectBg}>
      {#if preset === 'button'}<span class="btn-text">Get started</span>{/if}
    </div>
  {:else if kind === 'Conical'}
    <canvas bind:this={cv}></canvas>
  {/if}

  <svg bind:this={svg} viewBox="0 0 640 400" width="640" height="400">
    {#if kind === 'Linear' || kind === 'Radial'}
      <defs>
        {#if kind === 'Linear'}
          <linearGradient id="g-lin" gradientUnits="userSpaceOnUse" x1={values.x1} y1={values.y1} x2={values.x2} y2={values.y2} spreadMethod={SPREAD[String(values.spread)]}>
            {#each stops as s}<stop offset={s.position} stop-color={css(s.color)} />{/each}
          </linearGradient>
        {:else}
          <radialGradient id="g-rad" gradientUnits="userSpaceOnUse" cx={values.centerX} cy={values.centerY} r={values.centerRadius} fx={values.focalX} fy={values.focalY} fr={values.focalRadius} spreadMethod={SPREAD[String(values.spread)]}>
            {#each stops as s}<stop offset={s.position} stop-color={css(s.color)} />{/each}
          </radialGradient>
        {/if}
      </defs>
      <path d={pathD} fill-rule="evenodd" fill="url(#{kind === 'Linear' ? 'g-lin' : 'g-rad'})" />
    {/if}

    {#if preset === 'spotlight'}<text x="300" y="190" class="spot-text">New: dark mode</text>{/if}

    {#if guides}
      {#if kind === 'Rectangle'}
        {@const vert = values.orientation !== 'Horizontal'}
        <line x1={vert ? a.x + a.w / 2 : a.x} y1={vert ? a.y : a.y + a.h / 2} x2={vert ? a.x + a.w / 2 : a.x + a.w} y2={vert ? a.y + a.h : a.y + a.h / 2} class="axis" marker-end="url(#arrow)" />
        <defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#fff" /></marker></defs>
        {#each stops as s}
          {@const px = vert ? a.x + a.w / 2 : a.x + s.position * a.w}
          {@const py = vert ? a.y + s.position * a.h : a.y + a.h / 2}
          <circle cx={px} cy={py} r="5" class="stop" fill={css(s.color)} />
        {/each}
      {:else if kind === 'Linear'}
        <line x1={values.x1} y1={values.y1} x2={values.x2} y2={values.y2} class="axis" />
      {:else if kind === 'Radial'}
        <circle cx={values.centerX} cy={values.centerY} r={values.centerRadius} class="ring" />
        {#if Number(values.focalRadius) > 0}<circle cx={values.focalX} cy={values.focalY} r={values.focalRadius} class="ring" />{/if}
      {/if}
    {/if}

    {#each handles as h (h.label)}
      <g class="handle" class:active={active === h.label} transform="translate({values[h.kx]} {values[h.ky]})" onpointerdown={(e) => start(e, h)} role="slider" tabindex="-1" aria-label={h.label} aria-valuenow={Number(values[h.kx])}>
        <circle r="16" class="hit" />
        <circle r={h.big ? 9 : 6.5} class="dot" />
        {#if guides}<text y="-15" class="lbl">{h.label}</text>{/if}
      </g>
    {/each}
  </svg>

  {#if preset === 'scrim'}
    <div class="cap"><b>Northern Lights Tour</b><span>6 nights · from $1,290</span></div>
  {/if}
</div>

<style>
  .stage { position: relative; width: 640px; height: 400px; background: #16191e; overflow: hidden; }
  .stage.light { background: #f2f4f7; }
  .rect, canvas, svg { position: absolute; }
  canvas { inset: 0; width: 640px; height: 400px; }
  svg { inset: 0; touch-action: none; }
  .rect { display: grid; place-items: center; }
  .btn-text { color: #fff; font: 700 26px 'Segoe UI', system-ui, sans-serif; }
  .photo { position: absolute; inset: 0; background: linear-gradient(#ff9a62, #7b4bd6); }
  .photo i { position: absolute; border-radius: 50%; }
  .sun { left: 400px; top: 40px; width: 150px; height: 150px; background: #ffd36b; }
  .hill1 { left: -120px; top: 230px; width: 520px; height: 520px; background: #2f6b4f; }
  .hill2 { left: 260px; top: 280px; width: 560px; height: 560px; background: #24563f; }
  .cap { position: absolute; left: 32px; top: 320px; display: flex; flex-direction: column; font-family: 'Segoe UI', system-ui, sans-serif; pointer-events: none; }
  .cap b { color: #fff; font-size: 34px; line-height: 1.2; }
  .cap span { color: #d0d6de; font-size: 18px; margin-top: 2px; }
  .spot-text { font: 700 30px 'Segoe UI', system-ui, sans-serif; fill: #1a1206; dominant-baseline: middle; }
  .axis { stroke: #fff; stroke-width: 1.5; stroke-dasharray: 5 4; opacity: .8; }
  .ring { fill: none; stroke: #fff; stroke-width: 1.2; stroke-dasharray: 4 4; opacity: .7; }
  .stop { stroke: #fff; stroke-width: 2; }
  .handle { cursor: grab; }
  .handle .hit { fill: transparent; }
  .handle .dot { fill: #0b0f14; stroke: #fff; stroke-width: 2.5; }
  .handle:hover .dot, .handle.active .dot { stroke: var(--accent); }
  .lbl { font: 600 12px var(--mono); fill: #fff; text-anchor: middle; paint-order: stroke; stroke: #0b0f14; stroke-width: 4px; pointer-events: none; }
</style>
