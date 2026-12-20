<script lang="ts">
  import { onMount } from 'svelte';
  import type { StageProps } from '../types';
  import { localPoint, drag, rgba } from '../util';
  import { Renderer, type Effect, type Uniform } from './gl';
  import { SOURCES } from './sources';
  import * as scenes from './scenes';

  let { values = $bindable(), stats = $bindable(), emit, guides, preset }: StageProps = $props();

  let cv: HTMLCanvasElement;
  let overlay: HTMLDivElement;
  let r: Renderer | null = null;
  let error = $state('');
  let time = 0;
  let rippleTime = $state(6);
  let center = $state([0.5, 0.5]);
  let fps = $state(0);
  let progress = $state(Number(values.progress ?? 0.5));
  let wire: string = $state('');

  const effects: Record<string, Effect> = {
    ripple: { x: 0, y: 0, w: 640, h: 400, frag: SOURCES['ripple.frag'] },
    flag: { x: 170, y: 110, w: 320, h: 200, vert: SOURCES['wave.vert'], frag: SOURCES['wave.frag'] },
    dissolve: { x: 0, y: 0, w: 640, h: 400, frag: SOURCES['dissolve.frag'] },
    filter: { x: 0, y: 0, w: 640, h: 400, frag: SOURCES['filter.frag'] },
    pixelate: { x: 0, y: 0, w: 640, h: 400, frag: SOURCES['pixelate.frag'] },
    plasma: { x: 0, y: 0, w: 640, h: 400, frag: SOURCES['plasma.frag'] },
  };
  const e = effects[preset];
  const samplers: Record<string, string[]> = { ripple: ['source'], flag: ['source'], dissolve: ['from', 'to'], filter: ['source'], pixelate: ['source'], plasma: [] };
  const col = (c: unknown) => rgba(String(c));

  function uniforms(): Record<string, Uniform> {
    switch (preset) {
      case 'ripple': return { time: rippleTime, amplitude: Number(values.amplitude), frequency: Number(values.frequency), aspect: 640 / 400, center };
      case 'flag': return { time, amplitude: Number(values.waveAmplitude), frequency: Number(values.waveFrequency) };
      case 'dissolve': return { progress, edge: Number(values.edge), scale: Number(values.noiseScale), edgeColor: col(values.edgeColor) };
      case 'filter': return { time, sepia: Number(values.sepia), vignette: Number(values.vignette), grain: Number(values.grain) };
      case 'pixelate': return { blockSize: Number(values.blockSize), itemSize: [640, 400], area: [Number(values.areaX), Number(values.areaY), Number(values.areaW), Number(values.areaH)] };
      default: return { time, scale: Number(values.patternScale), color1: col(values.color1), color2: col(values.color2), color3: col(values.color3) };
    }
  }

  // The flag's mesh, moved like wave.vert does, for the Guides wireframe.
  function wireframe() {
    const cols = Math.max(1, Math.round(Number(values.meshResolution))), rows = 4;
    const A = Number(values.waveAmplitude), F = Number(values.waveFrequency);
    const pt = (i: number, j: number) => {
      const t = i / cols, phase = t * F - time * 4;
      return [170 + t * 320 - (1 - Math.cos(phase)) * A * 0.15 * t, 110 + (j / rows) * 200 + Math.sin(phase) * A * t];
    };
    const segs: string[] = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i < cols; i++) { const a = pt(i, j), b = pt(i + 1, j); segs.push(`M${a}L${b}`); }
    for (let i = 0; i <= cols; i++) for (let j = 0; j < rows; j++) { const a = pt(i, j), b = pt(i, j + 1); segs.push(`M${a}L${b}`); }
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const a = pt(i + 1, j), b = pt(i, j + 1); segs.push(`M${a}L${b}`); }
    return segs.join('');
  }

  onMount(() => {
    try {
      r = new Renderer(cv);
    } catch (err) {
      error = String(err);
      return;
    }
    r.setEffect({ ...e, mesh: preset === 'flag' ? [Math.round(Number(values.meshResolution)), 4] : [1, 1] });
    error = r.error;
    if (preset === 'dissolve') { r.texture('from', scenes.photo()); r.texture('to', scenes.night()); }
    else if (preset === 'flag') r.texture('source', scenes.flag());
    else if (preset === 'pixelate') r.texture('source', scenes.card());
    else if (preset !== 'plasma') r.texture('source', scenes.photo());

    let raf = 0, last = performance.now(), frames = 0, fpsAt = last, playT = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      // FrameAnimation { onTriggered: fx.time += frameTime (* speed) }
      time += dt * (preset === 'plasma' ? Number(values.speed) : 1);
      if (preset === 'ripple' && rippleTime < 6) rippleTime = Math.min(6, rippleTime + dt);
      if (preset === 'dissolve' && values.autoplay) {
        // 2.5 s in, 0.6 s pause, 2.5 s out, 0.6 s pause, InOutQuad.
        playT = (playT + dt) % 6.2;
        const q = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
        progress = playT < 2.5 ? q(playT / 2.5) : playT < 3.1 ? 1 : playT < 5.6 ? 1 - q((playT - 3.1) / 2.5) : 0;
      }
      r!.draw(e, uniforms(), samplers[preset]);
      if (preset === 'flag' && guides) wire = wireframe();
      frames++;
      if (now - fpsAt > 500) { fps = Math.round((frames * 1000) / (now - fpsAt)); frames = 0; fpsAt = now; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  });

  // A new GridMesh when the resolution changes.
  $effect(() => {
    const res = Math.max(1, Math.round(Number(values.meshResolution)));
    if (preset === 'flag' && r) r.setMesh(e, [res, 4]);
  });
  $effect(() => {
    if (!values.autoplay) progress = Number(values.progress);
  });

  $effect(() => {
    const px = e.w * e.h;
    const s: Record<string, string | number> = {
      'fragment runs / frame': px.toLocaleString('en-US'),
      'frames / s': fps,
    };
    if (preset === 'flag') {
      const c = Math.max(1, Math.round(Number(values.meshResolution)));
      s['mesh vertices'] = (c + 1) * 5;
      s['vertex runs / frame'] = (c + 1) * 5;
    }
    if (preset === 'ripple') s.time = rippleTime.toFixed(2);
    if (preset === 'dissolve') s.progress = progress.toFixed(2);
    stats = s;
  });

  function tap(ev: PointerEvent) {
    if (preset !== 'ripple') return;
    const p = localPoint(ev, overlay);
    center = [p.x / 640, p.y / 400];
    rippleTime = 0;
    emit('onTapped', `center = ${center[0].toFixed(2)}, ${center[1].toFixed(2)}`);
  }

  function moveArea(ev: PointerEvent, resize: boolean) {
    const start = localPoint(ev, overlay);
    const x0 = Number(values.areaX), y0 = Number(values.areaY), w0 = Number(values.areaW), h0 = Number(values.areaH);
    const round = (n: number) => Math.round(n * 1000) / 1000;
    drag(ev, overlay, (p) => {
      const dx = (p.x - start.x) / 640, dy = (p.y - start.y) / 400;
      if (resize) {
        values.areaW = round(Math.max(0.05, Math.min(1 - x0, w0 + dx)));
        values.areaH = round(Math.max(0.05, Math.min(1 - y0, h0 + dy)));
      } else {
        values.areaX = round(Math.max(0, Math.min(1 - w0, x0 + dx)));
        values.areaY = round(Math.max(0, Math.min(1 - h0, y0 + dy)));
      }
    }, () => emit(resize ? 'area resized' : 'area moved'));
  }
</script>

<div class="stage" class:light={preset === 'pixelate'}>
  {#if preset === 'flag'}<div class="pole"></div>{/if}
  <canvas bind:this={cv}></canvas>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="overlay" bind:this={overlay} onpointerdown={tap} style:cursor={preset === 'ripple' ? 'pointer' : 'default'}>
    {#if preset === 'pixelate'}
      <div class="area" style:left="{Number(values.areaX) * 640}px" style:top="{Number(values.areaY) * 400}px" style:width="{Number(values.areaW) * 640}px" style:height="{Number(values.areaH) * 400}px"
        onpointerdown={(ev) => moveArea(ev, false)}>
        <span class="grip" onpointerdown={(ev) => moveArea(ev, true)}></span>
      </div>
    {/if}
    {#if preset === 'flag' && guides}
      <svg viewBox="0 0 640 400" width="640" height="400"><path d={wire} class="wire" /></svg>
    {/if}
    {#if preset === 'ripple' && rippleTime >= 6}<div class="hint">Click anywhere</div>{/if}
  </div>
  {#if error}<pre class="err">{error}</pre>{/if}
</div>

<style>
  .stage { position: relative; width: 640px; height: 400px; background: #16191e; overflow: hidden; }
  .stage.light { background: #eef1f5; }
  canvas, .overlay { position: absolute; inset: 0; width: 640px; height: 400px; }
  .overlay { touch-action: none; }
  .overlay svg { position: absolute; inset: 0; pointer-events: none; }
  .wire { fill: none; stroke: rgba(255, 122, 182, .85); stroke-width: 1; }
  .pole { position: absolute; left: 162px; top: 100px; width: 8px; height: 290px; border-radius: 4px; background: #9aa6b5; }
  .area { position: absolute; border: 2px dashed rgba(255,255,255,.9); box-shadow: 0 0 0 1px rgba(0,0,0,.35); cursor: move; border-radius: 4px; }
  .grip { position: absolute; right: -7px; bottom: -7px; width: 14px; height: 14px; border-radius: 50%; background: #fff; border: 2px solid var(--accent); cursor: nwse-resize; }
  .hint { position: absolute; left: 50%; bottom: 16px; transform: translateX(-50%); padding: 5px 12px; border-radius: 999px; font: 500 13px var(--font); color: #fff; background: rgba(0,0,0,.45); pointer-events: none; }
  .err { position: absolute; inset: auto 10px 10px; margin: 0; max-height: 60%; overflow: auto; padding: 8px 10px; font: 12px var(--mono); color: #ffb4b4; background: rgba(60,10,14,.92); border-radius: 8px; white-space: pre-wrap; }
</style>
