<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import type { StageProps } from '../types';
  import { localPoint, seeded } from '../util';
  import { example, args, SLICES } from './demo.ts';

  let { values = $bindable(), stats = $bindable(), emit, preset }: StageProps = $props();

  const ex = example(preset);
  let el: HTMLCanvasElement;
  let ctx: CanvasRenderingContext2D | null = null;
  let paints = $state(0);
  let requests = $state(0);
  let lastMs = $state(0);
  let error = $state('');
  let strokes: { x: number; y: number }[][] = [];
  let hovered = -1;
  let frame = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  let seed = 7;

  const gaugeValue = new Tween(Number(values.value ?? 0), { duration: 500, easing: cubicOut });

  // The exact onPaint body from the code pane, as a function of the Canvas properties.
  let paintFn: ((...a: unknown[]) => void) | null = null;
  try {
    paintFn = new Function('getContext', 'width', 'height', ...ex.props.map((p) => p.name), ex.paint) as (...a: unknown[]) => void;
  } catch (e) {
    error = String(e);
  }

  function getContext() {
    return ctx;
  }

  function paint() {
    frame = 0;
    if (!ctx || !paintFn) return;
    const t = performance.now();
    try {
      paintFn(getContext, 640, 400, ...args(values, preset, { strokes, hovered, value: gaugeValue.current }));
      error = '';
    } catch (e) {
      error = String(e);
    }
    lastMs = performance.now() - t;
    paints++;
    emit('onPaint');
  }

  /** Like Canvas.requestPaint(): many calls in one frame give one paint. */
  function requestPaint() {
    requests++;
    if (!frame) frame = requestAnimationFrame(paint);
  }

  onMount(() => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    el.width = 640 * dpr;
    el.height = 400 * dpr;
    const c = el.getContext('2d')!;
    // QML's ctx.reset() clears and resets all state. Keep the device-pixel scale after it.
    const native = (c as unknown as { reset?: () => void }).reset?.bind(c);
    (c as unknown as { reset: () => void }).reset = () => {
      if (native) native();
      else {
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, el.width, el.height);
      }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    ctx = c;
    paint(); // a Canvas paints once when it becomes available
    if (preset === 'clock') restartClock();
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(timer);
    };
  });

  function restartClock() {
    clearInterval(timer);
    timer = setInterval(requestPaint, values.sweep ? 50 : 1000);
  }

  // on<Prop>Changed: requestPaint(), but only if the code has those handlers.
  $effect(() => {
    gaugeValue.target = Number(values.value ?? 0);
  });
  $effect(() => {
    const watched = ex.props.filter((p) => !p.key && p.name !== 'value').map((p) => values[p.name]);
    void JSON.stringify(watched);
    void values.holeRatio;
    const v = gaugeValue.current;
    void v;
    if (untrack(() => !ctx)) return;
    if (preset === 'clock') {
      untrack(() => { restartClock(); requestPaint(); });
      return;
    }
    if (ex.manual || values.repaintOnChange) untrack(requestPaint);
  });

  $effect(() => {
    stats = {
      'onPaint calls': paints,
      'requestPaint calls': requests,
      'last paint': lastMs.toFixed(2) + ' ms',
      ...(preset === 'signature' ? { strokes: paints >= 0 ? strokes.length : 0 } : {}),
    };
  });

  // ---------- interaction ----------
  let drawing = false;
  function down(e: PointerEvent) {
    const p = localPoint(e, el);
    if (preset === 'signature') {
      drawing = true;
      el.setPointerCapture(e.pointerId);
      strokes.push([p]);
      emit('onPressed', `${Math.round(p.x)}, ${Math.round(p.y)}`);
      requestPaint();
    }
  }
  function move(e: PointerEvent) {
    const p = localPoint(e, el);
    if (preset === 'signature' && drawing) {
      strokes[strokes.length - 1].push(p);
      emit('onPositionChanged');
      requestPaint();
    } else if (preset === 'donut') {
      const hit = sliceAt(p.x, p.y);
      if (hit !== hovered) {
        hovered = hit;
        emit('hovered', String(hit));
        if (values.repaintOnChange) requestPaint();
      }
    }
  }
  function up() {
    drawing = false;
  }
  function leave() {
    if (preset === 'donut' && hovered !== -1) {
      hovered = -1;
      emit('onExited');
      if (values.repaintOnChange) requestPaint();
    }
  }
  function sliceAt(x: number, y: number) {
    const dx = x - 210, dy = y - 200;
    const d = Math.hypot(dx, dy);
    if (d > 152 || d < 140 * Number(values.holeRatio)) return -1;
    let a = Math.atan2(dy, dx) + Math.PI / 2;
    if (a < 0) a += Math.PI * 2;
    const total = SLICES.reduce((s, x) => s + x.value, 0);
    let acc = 0;
    for (let i = 0; i < SLICES.length; i++) {
      acc += (SLICES[i].value / total) * Math.PI * 2;
      if (a < acc) return i;
    }
    return -1;
  }
  function clear() {
    strokes = [];
    emit('onClicked', 'Clear');
    requestPaint();
  }
  function newData() {
    const r = seeded(seed++ * 977);
    let s = 0.3 + r() * 0.3;
    values.samples = Array.from({ length: 12 }, () => (s = Math.min(0.95, Math.max(0.05, s + (r() - 0.45) * 0.22))))
      .map((x) => Math.round(x * 100) / 100);
    emit('samples replaced');
  }
  function manualPaint() {
    emit('requestPaint()', 'by hand');
    requestPaint();
  }
</script>

<div class="wrap" class:paper={preset === 'signature'}>
  <canvas
    bind:this={el}
    style:cursor={preset === 'signature' ? 'crosshair' : 'default'}
    onpointerdown={down}
    onpointermove={move}
    onpointerup={up}
    onpointerleave={leave}
  ></canvas>
  <div class="ctl">
    {#if preset === 'sparkline'}<button onclick={newData}>New data</button>{/if}
    {#if !ex.manual}<button onclick={manualPaint} class="rp">requestPaint()</button>{/if}
  </div>
  {#if preset === 'signature'}<button class="clear" onclick={clear}>Clear</button>{/if}
  {#if error}<pre class="err">{error}</pre>{/if}
</div>

<style>
  .wrap { position: relative; width: 640px; height: 400px; background: #16191e; }
  .wrap.paper { background: #f7f4ec; }
  canvas { display: block; width: 640px; height: 400px; touch-action: none; }
  .ctl { position: absolute; left: 14px; bottom: 14px; display: flex; gap: 8px; }
  .ctl button, .clear {
    font: 500 13px var(--font); color: #e8edf3; cursor: pointer;
    background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.16); border-radius: 8px; padding: 6px 12px;
  }
  .ctl button:hover { border-color: var(--accent); }
  .ctl .rp { font-family: var(--mono); font-size: 12px; color: var(--accent-2); }
  .clear { position: absolute; right: 16px; top: 16px; color: #1d2a3a; background: #e6e0d0; border-color: #cfc7b2; }
  .err { position: absolute; inset: auto 10px 10px; margin: 0; padding: 8px 10px; font: 12px var(--mono); color: #ffb4b4; background: rgba(60,10,14,.92); border-radius: 8px; }
</style>
