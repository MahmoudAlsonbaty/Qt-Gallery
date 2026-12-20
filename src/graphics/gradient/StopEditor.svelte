<script lang="ts">
  import type { Values } from '../../lib/types';
  import { css, rgba } from '../util';
  import type { Stop } from './demo.ts';

  let { values = $bindable(), emit }: { values: Values; emit: (e: string, d?: string) => void } = $props();

  let bar: HTMLDivElement;
  let sel = $state(0);
  const stops = $derived(values.stops as Stop[]);
  const sorted = $derived([...stops].map((s, i) => ({ ...s, i })).sort((a, b) => a.position - b.position));
  const bg = $derived(`linear-gradient(to right, ${sorted.map((s) => `${css(s.color)} ${s.position * 100}%`).join(', ')})`);
  const cur = $derived(stops[Math.min(sel, stops.length - 1)]);

  const hex2 = (n: number) => Math.round(n * 255).toString(16).padStart(2, '0');
  const rgbOf = (c: string) => { const [r, g, b] = rgba(c); return '#' + hex2(r) + hex2(g) + hex2(b); };
  const alphaOf = (c: string) => rgba(c)[3];
  /** Qt's #aarrggbb, or #rrggbb when opaque. */
  const withAlpha = (rgb: string, a: number) => (a >= 0.999 ? rgb : '#' + hex2(a) + rgb.slice(1));

  function update(i: number, patch: Partial<Stop>) {
    const next = stops.map((s) => ({ ...s }));
    next[i] = { ...next[i], ...patch };
    values.stops = next;
  }

  function posAt(e: PointerEvent) {
    const r = bar.getBoundingClientRect();
    return Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * 100) / 100;
  }

  function grab(e: PointerEvent, i: number) {
    e.stopPropagation();
    e.preventDefault();
    sel = i;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => update(i, { position: posAt(ev) });
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      emit('stop moved', `position: ${stops[i].position}`);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  // Click on the bar: add a stop there, coloured like the gradient at that point.
  function add(e: PointerEvent) {
    const p = posAt(e);
    const left = [...sorted].reverse().find((s) => s.position <= p) ?? sorted[0];
    const right = sorted.find((s) => s.position >= p) ?? sorted[sorted.length - 1];
    const t = right.position === left.position ? 0 : (p - left.position) / (right.position - left.position);
    const a = rgba(left.color), b = rgba(right.color);
    const mix = a.map((x, k) => x + (b[k] - x) * t);
    const color = withAlpha('#' + hex2(mix[0]) + hex2(mix[1]) + hex2(mix[2]), mix[3]);
    values.stops = [...stops.map((s) => ({ ...s })), { position: p, color }];
    sel = stops.length;
    emit('stop added', `position: ${p}`);
  }

  function remove() {
    if (stops.length <= 2) return;
    values.stops = stops.filter((_, i) => i !== sel).map((s) => ({ ...s }));
    sel = 0;
    emit('stop removed');
  }
</script>

<div class="editor">
  <div class="label">GradientStops <span>click the bar to add · drag a marker to move</span></div>
  <div class="bar-wrap">
    <div class="checker"></div>
    <div class="bar" bind:this={bar} style:background={bg} onpointerdown={add} role="presentation"></div>
    {#each stops as s, i}
      <button
        class="marker"
        class:sel={i === sel}
        style:left="{s.position * 100}%"
        style:--c={css(s.color)}
        onpointerdown={(e) => grab(e, i)}
        aria-label="Stop at {s.position}"
      ></button>
    {/each}
  </div>
  {#if cur}
    <div class="row">
      <label>position <input type="number" min="0" max="1" step="0.01" value={cur.position} oninput={(e) => update(sel, { position: Math.min(1, Math.max(0, Number(e.currentTarget.value))) })} /></label>
      <label>color <input type="color" value={rgbOf(cur.color)} oninput={(e) => update(sel, { color: withAlpha(e.currentTarget.value, alphaOf(cur.color)) })} /></label>
      <label>alpha <input type="range" min="0" max="1" step="0.01" value={alphaOf(cur.color)} oninput={(e) => update(sel, { color: withAlpha(rgbOf(cur.color), Number(e.currentTarget.value)) })} /></label>
      <code>{cur.color}</code>
      <button class="del" onclick={remove} disabled={stops.length <= 2}>Remove stop</button>
    </div>
  {/if}
</div>

<style>
  .editor { padding: 12px 16px 14px; border-top: 1px solid var(--line); }
  .label { font: 600 10.5px var(--font); text-transform: uppercase; letter-spacing: .08em; color: var(--text-3); margin-bottom: 8px; }
  .label span { text-transform: none; letter-spacing: 0; font-weight: 400; margin-left: 8px; }
  .bar-wrap { position: relative; height: 30px; margin: 0 8px; }
  .checker, .bar { position: absolute; inset: 0; border-radius: 6px; }
  .checker { background: repeating-conic-gradient(#3a3f47 0 25%, #23272d 0 50%) 0 0 / 12px 12px; }
  .bar { cursor: copy; box-shadow: inset 0 0 0 1px rgba(255,255,255,.15); }
  .marker {
    position: absolute; top: 18px; width: 16px; height: 22px; margin-left: -8px; padding: 0; cursor: ew-resize;
    border: 2px solid #fff; border-radius: 4px 4px 8px 8px; background: var(--c);
    box-shadow: 0 2px 6px rgba(0,0,0,.5);
  }
  .marker.sel { border-color: var(--accent); transform: scale(1.15); }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; margin-top: 22px; font-size: 12px; color: var(--text-2); }
  .row label { display: flex; align-items: center; gap: 6px; font-family: var(--mono); }
  .row input[type='number'] { width: 64px; font: 12px var(--mono); color: var(--accent-2); background: rgba(255,255,255,.04); border: 1px solid var(--line); border-radius: 6px; padding: 3px 6px; }
  .row input[type='color'] { width: 30px; height: 22px; padding: 0; border: none; background: none; cursor: pointer; }
  .row input[type='range'] { width: 90px; accent-color: var(--accent); }
  .row code { font-size: 12px; color: var(--text); }
  .del { margin-left: auto; font: 500 11.5px var(--font); color: var(--text-2); background: none; border: 1px solid var(--line-2); border-radius: 6px; padding: 3px 9px; cursor: pointer; }
  .del:disabled { opacity: .35; cursor: default; }
</style>
