<script lang="ts">
  import { untrack } from 'svelte';
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  const FRAME_W = 300;
  const FRAME_H = 200;

  const vertical = $derived(values.orientation !== 'Horizontal');
  const size = $derived(Math.min(1, Math.max(0.001, Number(values.size ?? 0.3))));
  const position = $derived(Number(values.position ?? 0));
  const minimumSize = $derived(Math.min(1, Math.max(0, Number(values.minimumSize ?? 0))));
  const policy = $derived(String(values.policy ?? 'AsNeeded'));
  const interactive = $derived(values.interactive !== false);
  const stepSize = $derived(Math.max(0, Number(values.stepSize ?? 0)));
  const snapMode = $derived(String(values.snapMode ?? 'NoSnap'));
  const hoverActive = $derived(values.hoverActive !== false);
  const padding = $derived(Math.max(0, Number(values.padding ?? 2)));
  const enabled = $derived(values.enabled !== false);

  // Qt's visualSize / visualPosition, which take minimumSize into account.
  const visualSize = $derived(Math.min(1, Math.max(size, minimumSize)));
  const visualPosition = $derived(
    visualSize > size && size < 1 ? (position / (1 - size)) * (1 - visualSize) : position,
  );

  let hovered = $state(false);
  let pressed = $state(false);
  const active = $derived(hoverActive && (hovered || pressed));
  const shown = $derived(policy === 'AlwaysOn' || (policy === 'AsNeeded' && active && size < 1));

  let lastActive = false;
  $effect(() => {
    const a = active;
    untrack(() => {
      if (a !== lastActive) emit('activeChanged', `active: ${a}`);
      lastActive = a;
    });
  });

  const length = $derived(vertical ? FRAME_H : FRAME_W);
  const avail = $derived(Math.max(1, length - 2 * padding));
  const thickness = $derived(6 + 2 * padding);

  const maxPos = $derived(Math.max(0, 1 - size));
  const clamp = (p: number) => Math.min(maxPos, Math.max(0, p));
  const snap = (p: number) => (stepSize > 0 ? Math.round(p / stepSize) * stepSize : p);

  function setPosition(p: number, byUser: boolean) {
    p = +clamp(p).toFixed(4);
    if (p === +position.toFixed(4)) return;
    values.position = p;
    if (byUser) emit('moved');
    emit('positionChanged', `position: ${p.toFixed(2)}`);
  }

  let bar: HTMLDivElement | undefined = $state();
  let grabOffset = 0; // in visual-position units
  const along = (e: PointerEvent) => {
    const r = bar!.getBoundingClientRect();
    return ((vertical ? e.clientY - r.top : e.clientX - r.left) - padding) / avail;
  };
  function fromVisual(vp: number) {
    // Inverse of visualPosition.
    return visualSize > size && visualSize < 1 ? (vp / (1 - visualSize)) * (1 - size) : vp;
  }
  function down(e: PointerEvent) {
    if (!interactive || !enabled || e.button !== 0 || !bar) return;
    bar.setPointerCapture(e.pointerId);
    pressed = true;
    emit('pressedChanged', 'pressed: true');
    const a = along(e);
    if (a >= visualPosition && a <= visualPosition + visualSize) grabOffset = a - visualPosition;
    else {
      // Pressing the track: Qt moves the handle so it's centred under the press.
      grabOffset = visualSize / 2;
      dragTo(a);
    }
  }
  function dragTo(a: number) {
    let p = fromVisual(a - grabOffset);
    if (snapMode === 'SnapAlways') p = snap(p);
    setPosition(p, true);
  }
  function move(e: PointerEvent) {
    if (!pressed) return;
    dragTo(along(e));
  }
  function up() {
    if (!pressed) return;
    pressed = false;
    if (snapMode === 'SnapOnRelease' && stepSize > 0) setPosition(snap(position), true);
    emit('pressedChanged', 'pressed: false');
  }
  function step(dir: 1 | -1) {
    setPosition(position + dir * (stepSize > 0 ? stepSize : 0.1), false);
  }
  function wheel(e: WheelEvent) {
    e.preventDefault();
    const d = (vertical ? e.deltaY : e.deltaY || e.deltaX) / (length / size);
    setPosition(position + d, false);
  }

  const contentLen = $derived(length / size);
</script>

<div class="qt-scrollbar-wrap">
  <div class="viewport" id="qt-sb-content" style:width="{FRAME_W}px" style:height="{FRAME_H}px" onwheel={wheel} role="presentation">
    <div
      class="content"
      class:horizontal={!vertical}
      style:width="{vertical ? FRAME_W : contentLen}px"
      style:height="{vertical ? contentLen : FRAME_H}px"
      style:transform={vertical ? `translateY(${-position * contentLen}px)` : `translateX(${-position * contentLen}px)`}
    >
      <span>Drag the bar</span>
    </div>
    <div
      bind:this={bar}
      class="qt-scrollbar"
      class:horizontal={!vertical}
      class:shown
      class:pressed
      class:hovered
      class:noninteractive={!interactive}
      class:disabled={!enabled}
      role="scrollbar"
      aria-controls="qt-sb-content"
      aria-orientation={vertical ? 'vertical' : 'horizontal'}
      aria-valuenow={Math.round(position * 100)}
      tabindex="-1"
      style:--sb-thick="{thickness}px"
      style:--sb-pad="{padding}px"
      onpointerenter={() => (hovered = true)}
      onpointerleave={() => (hovered = false)}
      onpointerdown={down}
      onpointermove={move}
      onpointerup={up}
      onpointercancel={up}
    >
      <span class="bg" data-part="background"></span>
      <span
        class="handle"
        data-part="contentItem"
        style:top={vertical ? `${padding + visualPosition * avail}px` : undefined}
        style:height={vertical ? `${visualSize * avail}px` : undefined}
        style:left={vertical ? undefined : `${padding + visualPosition * avail}px`}
        style:width={vertical ? undefined : `${visualSize * avail}px`}
      ></span>
    </div>
  </div>
  <div class="readout">
    <span>position <b>{position.toFixed(2)}</b> / max {maxPos.toFixed(2)}</span>
    <span>size {size.toFixed(2)}</span>
    {#if minimumSize > size}<span>visualSize {visualSize.toFixed(2)} · visualPosition {visualPosition.toFixed(2)}</span>{/if}
    <span class:on={active}>active {active}</span>
    <span>{shown ? 'drawn' : policy === 'AlwaysOff' ? 'hidden (AlwaysOff)' : size >= 1 ? 'hidden (size ≥ 1)' : `hidden (inactive) · hover the ${vertical ? 'right' : 'bottom'} edge`}</span>
  </div>
  <div class="steps">
    <button type="button" onclick={() => step(-1)}>decrease()</button>
    <button type="button" onclick={() => step(1)}>increase()</button>
    <small>by {stepSize > 0 ? stepSize : '0.1 (stepSize is 0)'}</small>
  </div>
</div>
