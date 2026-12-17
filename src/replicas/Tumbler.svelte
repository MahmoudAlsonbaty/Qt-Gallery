<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  const count = $derived(Math.max(1, Math.round(Number(values.model ?? 24))));
  const vic = $derived(Math.max(1, Math.round(Number(values.visibleItemCount ?? 5))));
  const width = $derived(Number(values.width ?? 60));
  const height = $derived(Number(values.height ?? 200));
  const itemH = $derived(height / vic);
  const fontPx = $derived(Number(values['font.pixelSize'] ?? 14));
  const enabled = $derived(values.enabled !== false);
  const custom = $derived(Boolean(values.customDelegate));
  const wrapSetting = $derived(String(values.wrap ?? 'auto'));
  // Qt: left unset, wrap is true when count >= visibleItemCount.
  const wrap = $derived(wrapSetting === 'auto' ? count >= vic : wrapSetting === 'true');

  /** Position of the wheel in items: the index sitting in the middle, fractional while moving. */
  let pos = $state(Number(untrack(() => values.currentIndex) ?? 0));
  let moving = $state(false);
  let dragging = false;
  let raf = 0;
  let lastWrap: boolean | undefined;

  const mod = (n: number, m: number) => ((n % m) + m) % m;
  const indexAt = (p: number) => (wrap ? mod(Math.round(p), count) : Math.min(count - 1, Math.max(0, Math.round(p))));
  const current = $derived(indexAt(pos));

  function setMoving(m: boolean) {
    if (moving === m) return;
    moving = m;
    emit('movingChanged', `moving: ${m}`);
  }

  // Report the middle item as it changes, like Qt does while the wheel turns.
  $effect(() => {
    const c = current;
    untrack(() => {
      if (Number(values.currentIndex) !== c) {
        values.currentIndex = c;
        emit('currentIndexChanged', `currentIndex: ${c}`);
      }
    });
  });

  // The panel (or code) set currentIndex: turn the wheel there.
  $effect(() => {
    const want = Math.min(count - 1, Math.max(0, Math.round(Number(values.currentIndex ?? 0))));
    untrack(() => {
      if (dragging || moving || want === current) return;
      let target = want;
      if (wrap) {
        // Take the short way round.
        const base = Math.round(pos);
        let d = mod(want - mod(base, count), count);
        if (d > count / 2) d -= count;
        target = base + d;
      }
      animateTo(target);
    });
  });

  // A new model resets the wheel, as in Qt.
  let lastCount = untrack(() => count);
  $effect(() => {
    const c = count;
    untrack(() => {
      if (c === lastCount) return;
      lastCount = c;
      cancelAnimationFrame(raf);
      pos = 0;
      emit('countChanged', `count: ${c}`);
    });
  });
  $effect(() => {
    const w = wrap;
    untrack(() => {
      if (lastWrap !== undefined && lastWrap !== w) {
        emit('wrapChanged', `wrap: ${w}`);
        if (!w) pos = indexAt(pos);
      }
      lastWrap = w;
    });
  });

  function animateTo(target: number, ms = 260) {
    cancelAnimationFrame(raf);
    if (!wrap) target = Math.min(count - 1, Math.max(0, target));
    const from = pos;
    const t0 = performance.now();
    setMoving(true);
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / ms);
      const e = 1 - Math.pow(1 - t, 3);
      pos = from + (target - from) * e;
      if (t < 1) raf = requestAnimationFrame(step);
      else {
        pos = target;
        setMoving(false);
      }
    };
    raf = requestAnimationFrame(step);
  }
  onDestroy(() => {
    if (typeof window !== 'undefined') cancelAnimationFrame(raf);
  });

  let startY = 0;
  let startPos = 0;
  let samples: { y: number; t: number }[] = [];
  function onDown(e: PointerEvent) {
    if (!enabled || e.button !== 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    (e.currentTarget as HTMLElement).focus();
    cancelAnimationFrame(raf);
    dragging = true;
    startY = e.clientY;
    startPos = pos;
    samples = [{ y: e.clientY, t: performance.now() }];
  }
  function onMove(e: PointerEvent) {
    if (!dragging) return;
    let p = startPos - (e.clientY - startY) / itemH;
    if (!wrap) {
      // Rubber-band a little past the ends.
      if (p < 0) p = p / 3;
      if (p > count - 1) p = count - 1 + (p - (count - 1)) / 3;
    }
    if (Math.abs(p - pos) > 0.001) setMoving(true);
    pos = p;
    samples.push({ y: e.clientY, t: performance.now() });
    if (samples.length > 6) samples.shift();
  }
  function onUp() {
    if (!dragging) return;
    dragging = false;
    const a = samples[0];
    const b = samples[samples.length - 1];
    const dt = Math.max(1, b.t - a.t);
    const v = (b.y - a.y) / dt; // px per ms
    const fling = Math.abs(v) > 0.3 ? -v * 220 / itemH : 0;
    const target = Math.round(pos + fling);
    animateTo(target, fling ? 420 : 220);
  }
  function onWheel(e: WheelEvent) {
    if (!enabled || values.wheelEnabled === false) return;
    e.preventDefault();
    const base = Math.round(pos);
    animateTo(base + (e.deltaY > 0 ? 1 : -1), 180);
  }
  function onKey(e: KeyboardEvent) {
    if (!enabled) return;
    if (e.key === 'ArrowDown') animateTo(Math.round(pos) + 1, 180);
    else if (e.key === 'ArrowUp') animateTo(Math.round(pos) - 1, 180);
    else return;
    e.preventDefault();
  }

  const half = $derived(Math.ceil(vic / 2) + 1);
  const rows = $derived.by(() => {
    const out: { key: number; index: number; y: number; d: number }[] = [];
    const base = Math.round(pos);
    for (let k = base - half; k <= base + half; k++) {
      if (!wrap && (k < 0 || k >= count)) continue;
      const d = k - pos;
      if (Math.abs(d) > vic / 2 + 0.5) continue;
      out.push({ key: k, index: wrap ? mod(k, count) : k, y: height / 2 + d * itemH - itemH / 2, d });
    }
    return out;
  });
</script>

<div class="qt-tumbler-wrap">
  <div
    class="qt-tumbler"
    class:disabled={!enabled}
    role="spinbutton"
    tabindex={enabled ? 0 : -1}
    aria-valuenow={current}
    aria-valuemin={0}
    aria-valuemax={count - 1}
    style:width="{width}px"
    style:height="{height}px"
    style:font-size="{fontPx}px"
    onpointerdown={onDown}
    onpointermove={onMove}
    onpointerup={onUp}
    onpointercancel={onUp}
    onwheel={onWheel}
    onkeydown={onKey}
  >
    <span class="bg" data-part="background" style:top="{height / 2 - itemH / 2}px" style:height="{itemH}px"></span>
    <div class="view" data-part="contentItem">
      {#each rows as r (r.key)}
        <span
          class="item"
          class:current={r.index === current}
          style:top="{r.y}px"
          style:height="{itemH}px"
          style:opacity={Math.max(0, 1 - Math.abs(r.d) / (vic / 2))}
          style:transform={custom ? `scale(${Math.max(0.2, 1 - Math.abs(r.d) * 0.12)})` : undefined}
        >{custom ? String(r.index).padStart(2, '0') : r.index}</span>
      {/each}
    </div>
  </div>
  <div class="readout">
    <span>currentIndex <b>{current}</b></span>
    <span>item height {Math.round(itemH * 10) / 10} = {height} / {vic}</span>
    <span>wrap {wrap}{wrapSetting === 'auto' ? ` (auto: ${count} ${count >= vic ? '≥' : '<'} ${vic})` : ''}</span>
    <span>contentItem: {wrap ? 'PathView' : 'ListView'}</span>
    <span class:on={moving}>moving {moving}</span>
  </div>
</div>
