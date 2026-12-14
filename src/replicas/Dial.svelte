<script lang="ts">
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  const START = -140;
  const END = 140;
  const SPAN = END - START;

  const from = $derived(Number(values.from ?? 0));
  const to = $derived(Number(values.to ?? 1));
  const stepSize = $derived(Number(values.stepSize ?? 0));
  const snapMode = $derived(String(values.snapMode ?? 'NoSnap'));
  const inputMode = $derived(String(values.inputMode ?? 'Circular'));
  const wrap = $derived(Boolean(values.wrap));
  const live = $derived(values.live !== false);
  const enabled = $derived(values.enabled !== false);

  let down = $state(false);
  /** Qt's Dial.position while dragging, 0..1. Null when not dragging. */
  let dragPos = $state<number | null>(null);
  let startX = 0;
  let startY = 0;
  let startPos = 0;
  let el: HTMLDivElement;

  const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
  const valueToPos = (v: number) => (to === from ? 0 : clamp01((v - from) / (to - from)));
  const snap = (pos: number) => {
    if (!stepSize || to === from) return pos;
    const steps = Math.abs(to - from) / stepSize;
    return clamp01(Math.round(pos * steps) / steps);
  };
  const posToValue = (pos: number) => {
    const v = from + (to - from) * pos;
    return +v.toFixed(4);
  };

  const valuePos = $derived(valueToPos(Number(values.value ?? 0)));
  // position follows the pointer; with SnapAlways it jumps to steps while dragging.
  const position = $derived(dragPos === null ? valuePos : snapMode === 'SnapAlways' ? snap(dragPos) : dragPos);
  const angle = $derived(START + position * SPAN);

  function setValue(pos: number) {
    const v = posToValue(snapMode === 'NoSnap' ? pos : snap(pos));
    if (v === Number(values.value)) return;
    values.value = v;
    emit('moved', `value: ${v}`);
  }

  function pointerPos(e: PointerEvent): number | null {
    const r = el.getBoundingClientRect();
    if (inputMode === 'Horizontal') return clamp01(startPos + (e.clientX - startX) / 200);
    if (inputMode === 'Vertical') return clamp01(startPos - (e.clientY - startY) / 200);
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const a = (Math.atan2(dx, -dy) * 180) / Math.PI; // 0 = up, clockwise positive
    if (a < START || a > END) {
      // The dead zone at the bottom. Without wrap the handle stays at the nearest end.
      if (wrap) return null;
      const cur = dragPos ?? valuePos;
      return cur > 0.5 ? 1 : 0;
    }
    const p = (a - START) / SPAN;
    // Without wrap, don't jump straight from one end to the other across the gap.
    if (!wrap && dragPos !== null && Math.abs(p - dragPos) > 0.5) return dragPos;
    return p;
  }

  function press(e: PointerEvent) {
    if (!enabled || e.button !== 0) return;
    el.setPointerCapture(e.pointerId);
    el.focus();
    down = true;
    startX = e.clientX;
    startY = e.clientY;
    startPos = valuePos;
    dragPos = valuePos;
    emit('pressedChanged', 'pressed: true');
    if (inputMode === 'Circular') move(e);
  }
  function move(e: PointerEvent) {
    if (!down) return;
    const p = pointerPos(e);
    if (p === null) return;
    dragPos = p;
    if (live && snapMode !== 'SnapOnRelease') setValue(p);
  }
  function release() {
    if (!down) return;
    down = false;
    if (dragPos !== null) setValue(dragPos);
    dragPos = null;
    emit('pressedChanged', 'pressed: false');
  }
  function key(e: KeyboardEvent) {
    if (!enabled) return;
    const step = stepSize || (to - from) / 10;
    const dir = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const lo = Math.min(from, to);
    const hi = Math.max(from, to);
    let v = Number(values.value ?? 0) + dir * step * Math.sign(to - from || 1);
    v = Math.min(hi, Math.max(lo, v));
    values.value = +v.toFixed(4);
    emit('moved', `value: ${values.value}`);
  }

  // The value arc, drawn on a 100×100 viewBox.
  const R = 40;
  function point(deg: number) {
    const rad = (deg * Math.PI) / 180;
    return [50 + R * Math.sin(rad), 50 - R * Math.cos(rad)];
  }
  function arc(a0: number, a1: number) {
    const [x0, y0] = point(a0);
    const [x1, y1] = point(a1);
    return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${R} ${R} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  }
</script>

<div class="qt-dial-wrap">
  <div
    class="qt-dial"
    class:down
    class:disabled={!enabled}
    bind:this={el}
    role="slider"
    tabindex={enabled ? 0 : -1}
    aria-valuemin={from}
    aria-valuemax={to}
    aria-valuenow={Number(values.value)}
    onpointerdown={press}
    onpointermove={move}
    onpointerup={release}
    onpointercancel={release}
    onkeydown={key}
  >
    <svg class="bg" data-part="background" viewBox="0 0 100 100" aria-hidden="true">
      <circle class="face" cx="50" cy="50" r="47" />
      <path class="track" d={arc(START, END)} />
      {#if position > 0.002}<path class="fill" d={arc(START, angle)} />{/if}
    </svg>
    <span class="handle" data-part="handle" style:transform="rotate({angle}deg)"><i></i></span>
  </div>
  <span class="readout">value {Number(values.value ?? 0).toFixed(2)} · position {position.toFixed(2)} · angle {Math.round(angle)}°</span>
</div>
