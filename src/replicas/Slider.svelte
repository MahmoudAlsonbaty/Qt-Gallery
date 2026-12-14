<script lang="ts">
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
    length = 240,
  }: { values: Values; emit?: (signal: string, args?: string) => void; length?: number } = $props();

  const from = $derived(Number(values.from ?? 0));
  const to = $derived(Number(values.to ?? 1));
  const step = $derived(Number(values.stepSize ?? 0));
  const snapMode = $derived(String(values.snapMode ?? 'NoSnap'));
  const vertical = $derived(values.orientation === 'Vertical');
  const enabled = $derived(values.enabled !== false);
  const live = $derived(values.live !== false);

  let down = $state(false);
  /** While dragging, the handle follows `dragPos` (Qt's `position`) instead of `value`. */
  let dragPos = $state<number | null>(null);
  let el: HTMLDivElement;

  const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, Math.min(a, b)), Math.max(a, b));
  const range = $derived(to - from || 1);
  const valueToPos = (v: number) => (clamp(v, from, to) - from) / range;
  const posToValue = (p: number) => from + p * range;
  function snapPos(p: number) {
    if (!step) return p;
    const v = Math.round((posToValue(p) - from) / step) * step + from;
    return valueToPos(v);
  }

  const position = $derived(dragPos ?? valueToPos(Number(values.value ?? 0)));
  const pct = $derived(position * 100);

  function setValue(v: number) {
    const nv = +clamp(v, from, to).toFixed(6);
    if (nv !== values.value) {
      values.value = nv;
      emit('valueChanged', `value: ${+nv.toFixed(2)}`);
    }
  }

  function posFromEvent(e: PointerEvent) {
    const r = el.getBoundingClientRect();
    const inset = 14;
    const p = vertical
      ? 1 - (e.clientY - r.top - inset) / (r.height - inset * 2)
      : (e.clientX - r.left - inset) / (r.width - inset * 2);
    return clamp(p, 0, 1);
  }

  function track(e: PointerEvent) {
    let p = posFromEvent(e);
    if (snapMode === 'SnapAlways') p = snapPos(p);
    dragPos = p;
    if (live) {
      // With SnapOnRelease the handle moves freely but `value` is still snapped.
      setValue(posToValue(snapMode === 'NoSnap' ? p : snapPos(p)));
    }
    emit('moved', `value: ${+posToValue(snapMode === 'NoSnap' ? p : snapPos(p)).toFixed(2)}`);
  }

  function press(e: PointerEvent) {
    if (!enabled || e.button !== 0) return;
    el.setPointerCapture(e.pointerId);
    el.focus();
    down = true;
    emit('pressedChanged', 'pressed: true');
    track(e);
  }
  function move(e: PointerEvent) {
    if (down) track(e);
  }
  function release() {
    if (!down) return;
    down = false;
    const p = dragPos ?? position;
    setValue(posToValue(snapMode === 'NoSnap' ? p : snapPos(p)));
    dragPos = null;
    emit('pressedChanged', 'pressed: false');
  }

  function key(e: KeyboardEvent) {
    if (!enabled) return;
    const inc = step || range / 10;
    const up = vertical ? 'ArrowUp' : 'ArrowRight';
    const dn = vertical ? 'ArrowDown' : 'ArrowLeft';
    if (e.key !== up && e.key !== dn) return;
    e.preventDefault();
    setValue(Number(values.value) + (e.key === up ? inc : -inc) * Math.sign(range));
    emit('moved', `value: ${+Number(values.value).toFixed(2)}`);
  }
</script>

<div
  bind:this={el}
  class="qt-slider"
  class:horizontal={!vertical}
  class:vertical
  class:down
  class:disabled={!enabled}
  style:--len="{length}px"
  role="slider"
  tabindex={enabled ? 0 : -1}
  aria-valuemin={from}
  aria-valuemax={to}
  aria-valuenow={Number(values.value)}
  aria-orientation={vertical ? 'vertical' : 'horizontal'}
  onpointerdown={press}
  onpointermove={move}
  onpointerup={release}
  onpointercancel={release}
  onkeydown={key}
>
  <div class="track" data-part="background">
    <div class="fill" style={vertical ? `height:${pct}%` : `width:${pct}%`}></div>
  </div>
  <div
    class="handle"
    data-part="handle"
    style={vertical
      ? `top: calc(14px + (100% - 28px) * ${1 - position})`
      : `left: calc(14px + (100% - 28px) * ${position})`}
  ></div>
</div>
