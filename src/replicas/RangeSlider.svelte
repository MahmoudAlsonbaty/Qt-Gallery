<script lang="ts">
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  type Which = 'first' | 'second';

  const from = $derived(Number(values.from ?? 0));
  const to = $derived(Number(values.to ?? 1));
  const step = $derived(Number(values.stepSize ?? 0));
  const snapMode = $derived(String(values.snapMode ?? 'NoSnap'));
  const vertical = $derived(values.orientation === 'Vertical');
  const enabled = $derived(values.enabled !== false);
  const live = $derived(values.live !== false);
  const mirrored = $derived(Boolean(values['LayoutMirroring.enabled']) && !vertical);

  let active = $state<Which | null>(null);
  let focusHandle = $state<Which>('first');
  /** While dragging, the active handle follows its Qt `position` instead of its value. */
  let dragPos = $state<number | null>(null);
  let el: HTMLDivElement;

  const lo = $derived(Math.min(from, to));
  const hi = $derived(Math.max(from, to));
  const range = $derived(to - from || 1);
  const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);
  const valueToPos = (v: number) => clamp((clamp(v, lo, hi) - from) / range, 0, 1);
  const posToValue = (p: number) => from + p * range;
  const snapPos = (p: number) => (step ? valueToPos(Math.round((posToValue(p) - from) / step) * step + from) : p);

  const firstValue = $derived(Number(values['first.value'] ?? 0));
  const secondValue = $derived(Number(values['second.value'] ?? 1));
  // Qt keeps first.value <= second.value: each handle stops at the other.
  const firstPos = $derived(active === 'first' && dragPos !== null ? dragPos : valueToPos(firstValue));
  const secondPos = $derived(active === 'second' && dragPos !== null ? dragPos : valueToPos(secondValue));
  const vis = (p: number) => (vertical || mirrored ? 1 - p : p);

  function setValue(which: Which, v: number) {
    const key = `${which}.value`;
    const bound = which === 'first' ? [lo, secondValue] : [firstValue, hi];
    const nv = +clamp(v, Math.min(bound[0], bound[1]), Math.max(bound[0], bound[1])).toFixed(6);
    if (nv === values[key]) return;
    values[key] = nv;
    emit(`${which}.valueChanged`, `value: ${+nv.toFixed(2)}`);
  }

  function posFromEvent(e: PointerEvent) {
    const r = el.getBoundingClientRect();
    const inset = 14;
    const p = vertical
      ? 1 - (e.clientY - r.top - inset) / (r.height - inset * 2)
      : (e.clientX - r.left - inset) / (r.width - inset * 2);
    return clamp(mirrored ? 1 - p : p, 0, 1);
  }

  function track(e: PointerEvent) {
    if (!active) return;
    let p = posFromEvent(e);
    // A handle can't pass the other one.
    p = active === 'first' ? Math.min(p, secondPos) : Math.max(p, firstPos);
    if (snapMode === 'SnapAlways') p = snapPos(p);
    dragPos = p;
    const v = posToValue(snapMode === 'NoSnap' ? p : snapPos(p));
    if (live) setValue(active, v);
    emit(`${active}.moved`, `value: ${+v.toFixed(2)}`);
  }

  function press(e: PointerEvent) {
    if (!enabled || e.button !== 0) return;
    el.setPointerCapture(e.pointerId);
    el.focus();
    const p = posFromEvent(e);
    // A press on the track grabs whichever handle is nearer.
    const target = (e.target as HTMLElement).dataset.handle as Which | undefined;
    active = target ?? (Math.abs(p - firstPos) <= Math.abs(p - secondPos) && !(p > secondPos) ? 'first' : 'second');
    focusHandle = active;
    emit(`${active}.pressedChanged`, 'pressed: true');
    track(e);
  }
  function release() {
    if (!active) return;
    const which = active;
    const p = dragPos ?? (which === 'first' ? firstPos : secondPos);
    setValue(which, posToValue(snapMode === 'NoSnap' ? p : snapPos(p)));
    dragPos = null;
    active = null;
    emit(`${which}.pressedChanged`, 'pressed: false');
  }

  function key(e: KeyboardEvent) {
    if (!enabled) return;
    if (e.key === 'Tab' && !e.shiftKey && focusHandle === 'first') {
      e.preventDefault();
      focusHandle = 'second';
      return;
    }
    if (e.key === 'Tab' && e.shiftKey && focusHandle === 'second') {
      e.preventDefault();
      focusHandle = 'first';
      return;
    }
    const inc = step || range / 10;
    const plus = vertical ? 'ArrowUp' : mirrored ? 'ArrowLeft' : 'ArrowRight';
    const minus = vertical ? 'ArrowDown' : mirrored ? 'ArrowRight' : 'ArrowLeft';
    if (e.key !== plus && e.key !== minus) return;
    e.preventDefault();
    const cur = focusHandle === 'first' ? firstValue : secondValue;
    setValue(focusHandle, cur + (e.key === plus ? inc : -inc) * Math.sign(range));
    emit(`${focusHandle}.moved`, `value: ${+Number(values[`${focusHandle}.value`]).toFixed(2)}`);
  }

  const at = (p: number) =>
    vertical ? `top: calc(14px + (100% - 28px) * ${1 - p})` : `left: calc(14px + (100% - 28px) * ${p})`;
  const fill = $derived.by(() => {
    const a = Math.min(vis(firstPos), vis(secondPos)) * 100;
    const b = Math.max(vis(firstPos), vis(secondPos)) * 100;
    return vertical ? `top:${100 - b}%; height:${b - a}%` : `left:${a}%; width:${b - a}%`;
  });
</script>

<div class="qt-range-wrap" class:vertical>
  <div
    bind:this={el}
    class="qt-slider qt-range"
    class:horizontal={!vertical}
    class:vertical
    class:disabled={!enabled}
    style:--len="240px"
    role="group"
    aria-label="RangeSlider"
    tabindex={enabled ? 0 : -1}
    onpointerdown={press}
    onpointermove={track}
    onpointerup={release}
    onpointercancel={release}
    onkeydown={key}
  >
    <div class="track" data-part="background">
      <div class="fill range-fill" style={fill}></div>
    </div>
    <div
      class="handle"
      class:down={active === 'first'}
      class:kb={focusHandle === 'first'}
      data-part="first.handle"
      data-handle="first"
      style={at(vis(firstPos))}
    ></div>
    <div
      class="handle"
      class:down={active === 'second'}
      class:kb={focusHandle === 'second'}
      data-part="second.handle"
      data-handle="second"
      style={at(vis(secondPos))}
    ></div>
  </div>
  <div class="readout">
    <span><b>first</b> {+firstValue.toFixed(2)} · pos {firstPos.toFixed(2)}</span>
    <span><b>second</b> {+secondValue.toFixed(2)} · pos {secondPos.toFixed(2)}</span>
    <span>span {+(secondValue - firstValue).toFixed(2)}</span>
  </div>
</div>
