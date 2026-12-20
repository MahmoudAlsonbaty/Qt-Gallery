<script lang="ts">
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import type { StageProps } from '../types';
  import { css, drag } from '../util';
  import { build, type Handle } from './demo.ts';
  import { svgD, dashes, type SPath } from './model.ts';

  let { values = $bindable(), stats = $bindable(), emit, guides, preset }: StageProps = $props();

  let svg: SVGSVGElement;
  let hover: Handle | null = $state(null);
  let dragging: string | null = $state(null);

  // The ring animates like the QML Behavior on sweepAngle.
  const ringValue = new Tween(Number(values.value ?? 0), { duration: 400, easing: cubicOut });
  $effect(() => {
    ringValue.target = Number(values.value ?? 0);
  });

  const shown = $derived(preset === 'ring' ? { ...values, value: ringValue.current } : values);
  const b = $derived(build(shown, preset));

  const CAP: Record<string, string> = { FlatCap: 'butt', SquareCap: 'square', RoundCap: 'round' };
  const JOIN: Record<string, string> = { MiterJoin: 'miter', BevelJoin: 'bevel', RoundJoin: 'round' };

  function style(p: SPath) {
    const sw = p.strokeWidth ?? Number(values.strokeWidth);
    const fill = p.fill ?? (values.fillEnabled === false ? 'transparent' : String(values.fillColor));
    const dashed = p.styled !== false && values.strokeStyle === 'DashLine';
    return {
      stroke: css(p.stroke === 'transparent' ? '#00000000' : (p.stroke ?? String(values.strokeColor))),
      sw: sw > 0 ? sw : 0,
      fill: fill === 'transparent' ? 'none' : css(fill),
      cap: CAP[p.cap ?? String(values.capStyle)] ?? 'square',
      join: JOIN[p.join ?? String(values.joinStyle)] ?? 'bevel',
      miter: Number(values.miterLimit) || 2,
      rule: values.fillRule === 'WindingFill' ? 'nonzero' : 'evenodd',
      dash: dashed ? dashes(values).map((d) => d * Math.max(sw, 1)).join(' ') : undefined,
      offset: dashed ? Number(values.dashOffset) * Math.max(sw, 1) : 0,
    };
  }

  $effect(() => {
    const s: Record<string, string | number> = {
      ShapePaths: b.paths.length,
      'path elements': b.paths.reduce((n, p) => n + p.els.length, 0),
    };
    if (preset === 'ring') s.sweepAngle = (3.6 * ringValue.current).toFixed(1) + '°';
    if (preset === 'chart') s.samples = (values.samples as number[]).length;
    if (preset === 'star') s.vertices = b.paths[0].els[0].t === 'polyline' ? b.paths[0].els[0].pts.length : 0;
    if (hover) s.handle = `${hover.label} = ${Math.round(hover.x)}, ${Math.round(hover.y)}`;
    stats = s;
  });

  function start(e: PointerEvent, h: Handle) {
    dragging = h.label;
    drag(
      e,
      svg,
      (p) => {
        h.set(values, Math.max(0, Math.min(640, p.x)), Math.max(0, Math.min(400, p.y)));
      },
      () => {
        dragging = null;
        emit('moved ' + h.label);
      },
    );
  }

  const ringPct = $derived(Math.round(ringValue.current));
</script>

<svg bind:this={svg} viewBox="0 0 640 400" width="640" height="400" class:grabbing={dragging}>
  <rect width="640" height="400" fill="#16191e" />
  <defs>
    {#each b.paths as p, i}
      {#if p.grad}
        <linearGradient id="sg{i}" gradientUnits="userSpaceOnUse" x1={p.grad.x1} y1={p.grad.y1} x2={p.grad.x2} y2={p.grad.y2}>
          {#each p.grad.stops as s}<stop offset={s.position} stop-color={css(s.color)} />{/each}
        </linearGradient>
      {/if}
    {/each}
  </defs>

  {#if guides && preset === 'chart'}
    {#each [0, 0.25, 0.5, 0.75, 1] as g}
      <line x1="70" x2="570" y1={340 - g * 260} y2={340 - g * 260} class="grid" />
    {/each}
  {/if}

  {#each b.paths as p, i}
    {@const s = style(p)}
    <path
      d={svgD(p)}
      fill={p.grad ? `url(#sg${i})` : s.fill}
      fill-rule={s.rule}
      stroke={s.sw > 0 ? s.stroke : 'none'}
      stroke-width={s.sw}
      stroke-linecap={s.cap}
      stroke-linejoin={s.join}
      stroke-miterlimit={s.miter}
      stroke-dasharray={s.dash}
      stroke-dashoffset={-s.offset}
    />
  {/each}

  {#if preset === 'ring'}
    <text x="320" y="200" class="big">{ringPct}%</text>
  {:else if preset === 'bubble'}
    <foreignObject x="180" y="104" width="280" height="140">
      <div class="bubble-text">Shapes can be any outline: chat bubbles, tooltips, callouts.</div>
    </foreignObject>
  {/if}

  {#if guides}
    {#each b.paths as p}
      <path d={svgD(p)} class="skeleton" />
    {/each}
    {#each b.arms as [x1, y1, x2, y2]}
      <line {x1} {y1} {x2} {y2} class="arm" />
    {/each}
  {/if}

  {#each b.handles as h (h.label)}
    <g
      class="handle"
      class:ctrl={h.kind === 'ctrl'}
      class:active={dragging === h.label}
      transform="translate({h.x} {h.y})"
      role="slider"
      tabindex="-1"
      aria-label={h.label}
      aria-valuenow={Math.round(h.y)}
      onpointerdown={(e) => start(e, h)}
      onpointerenter={() => (hover = h)}
      onpointerleave={() => (hover = null)}
    >
      <circle r="16" class="hit" />
      {#if h.kind === 'ctrl'}<rect x="-6.5" y="-6.5" width="13" height="13" rx="2" />{:else}<circle r="7" />{/if}
      {#if (hover === h || dragging === h.label) && guides}
        <text y="-16" class="lbl">{h.label} · {Math.round(h.x)}, {Math.round(h.y)}</text>
      {/if}
    </g>
  {/each}
</svg>

<style>
  svg { display: block; user-select: none; touch-action: none; }
  .grabbing { cursor: grabbing; }
  .grid { stroke: rgba(255,255,255,.06); stroke-width: 1; }
  .skeleton { fill: none; stroke: rgba(255,255,255,.35); stroke-width: 1; stroke-dasharray: 3 4; pointer-events: none; }
  .arm { stroke: rgba(165,139,255,.7); stroke-width: 1.5; stroke-dasharray: 4 3; }
  .handle { cursor: grab; }
  .handle .hit { fill: transparent; }
  .handle circle:not(.hit) { fill: #0b0f14; stroke: #fff; stroke-width: 2.5; transition: r .15s; }
  .handle rect { fill: #a58bff; stroke: #fff; stroke-width: 2; }
  .handle:hover circle:not(.hit), .handle.active circle:not(.hit) { stroke: var(--accent); }
  .handle:hover rect, .handle.active rect { stroke: var(--accent); }
  .lbl { font: 600 12px var(--mono); fill: #fff; text-anchor: middle; paint-order: stroke; stroke: #0b0f14; stroke-width: 4px; pointer-events: none; }
  .big { font: 700 46px 'Segoe UI', system-ui, sans-serif; fill: #fff; text-anchor: middle; dominant-baseline: central; }
  .bubble-text { color: #fff; font: 24px/1.3 'Segoe UI', system-ui, sans-serif; }
</style>
