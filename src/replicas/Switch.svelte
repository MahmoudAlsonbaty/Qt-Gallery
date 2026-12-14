<script lang="ts">
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  let down = $state(false);
  /** While the handle is dragged, Qt's `position` follows the pointer (0..1). */
  let dragPos = $state<number | null>(null);
  let startX = 0;
  let moved = false;
  let track: HTMLSpanElement;

  const enabled = $derived(values.enabled !== false);
  const checkable = $derived(values.checkable !== false);
  // AbstractButton.down is writable: setting it forces the pressed look.
  const forcedDown = $derived(Boolean(values.down));
  const mirrored = $derived(Boolean(values['LayoutMirroring.enabled']));
  const spacing = $derived(Number(values.spacing ?? 6));
  const fontPx = $derived(Number(values['font.pixelSize'] ?? 14));
  const checked = $derived(Boolean(values.checked));
  const position = $derived(dragPos ?? (checked ? 1 : 0));

  function set(v: boolean) {
    if (v === checked || !checkable) return;
    values.checked = v;
    emit('toggled', `checked: ${v}`);
  }

  function press(e: PointerEvent) {
    if (!enabled || e.button !== 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    down = true;
    moved = false;
    startX = e.clientX;
    emit('pressed');
  }
  function move(e: PointerEvent) {
    if (!down) return;
    if (!moved && Math.abs(e.clientX - startX) < 4) return;
    moved = true;
    const r = track.getBoundingClientRect();
    if (!checkable) return;
    const p = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    // Mirrored layouts flip the track, so position runs right to left.
    dragPos = mirrored ? 1 - p : p;
  }
  function release(e: PointerEvent) {
    if (!down) return;
    down = false;
    emit('released');
    if (moved && dragPos !== null) {
      // A drag decides by where the handle ends up; it is not a click.
      set(dragPos > 0.5);
      dragPos = null;
      return;
    }
    dragPos = null;
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    set(!checked);
    emit('clicked');
  }
  function key(e: KeyboardEvent) {
    if (!enabled || e.key !== ' ') return;
    e.preventDefault();
    set(!checked);
    emit('clicked');
  }
</script>

<div class="qt-switch-wrap">
<div
  class="qt-switch"
  class:down={down || forcedDown}
  class:mirrored
  style:--spacing="{spacing}px"
  style:font-size="{fontPx}px"
  class:on={checked}
  class:dragging={dragPos !== null}
  class:disabled={!enabled}
  role="switch"
  aria-checked={checked}
  aria-disabled={!enabled}
  tabindex={enabled ? 0 : -1}
  onpointerdown={press}
  onpointermove={move}
  onpointerup={release}
  onpointercancel={() => { down = false; dragPos = null; }}
  onkeydown={key}
>
  <span class="indicator track" data-part="indicator" bind:this={track} style:--pos={mirrored ? 1 - position : position}>
    <span class="knob"></span>
  </span>
  <span class="label" data-part="contentItem">{values.text}</span>
</div>
<span class="readout">position {position.toFixed(2)} · visualPosition {(mirrored ? 1 - position : position).toFixed(2)}</span>
</div>
