<script lang="ts">
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  let down = $state(false);
  let holdTimer: ReturnType<typeof setTimeout> | undefined;
  let held = false;

  const enabled = $derived(values.enabled !== false);
  const size = $derived(Number(values.size ?? 48));
  // RoundButton.radius: -1 (unset) means height / 2, a full circle.
  const rawRadius = $derived(Number(values.radius ?? -1));
  const radius = $derived(rawRadius < 0 ? size / 2 : Math.min(rawRadius, size / 2));
  const hasText = $derived(String(values.text ?? '').length > 0);

  function press(e: PointerEvent) {
    if (!enabled || e.button !== 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    down = true;
    held = false;
    emit('pressed');
    holdTimer = setTimeout(() => {
      held = true;
      emit('pressAndHold');
    }, 800);
  }
  function release(e: PointerEvent) {
    if (!down) return;
    clearTimeout(holdTimer);
    down = false;
    emit('released');
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom || held) return;
    if (values.checkable) {
      values.checked = !values.checked;
      emit('toggled', `checked: ${values.checked}`);
    }
    emit('clicked');
  }
  function key(e: KeyboardEvent) {
    if (!enabled || (e.key !== ' ' && e.key !== 'Enter')) return;
    e.preventDefault();
    if (values.checkable) {
      values.checked = !values.checked;
      emit('toggled', `checked: ${values.checked}`);
    }
    emit('clicked');
  }
</script>

<div class="qt-round-wrap">
  <button
    type="button"
    class="qt-button qt-round"
    class:down
    class:flat={values.flat}
    class:highlighted={values.highlighted}
    class:checked={values.checkable && values.checked}
    class:disabled={!enabled}
    style:width="{size}px"
    style:height="{size}px"
    style:--round-radius="{radius}px"
    aria-pressed={values.checkable ? Boolean(values.checked) : undefined}
    aria-disabled={!enabled}
    onpointerdown={press}
    onpointerup={release}
    onpointercancel={() => { clearTimeout(holdTimer); if (down) { down = false; emit('canceled'); } }}
    onkeydown={key}
  >
    <span class="bg" data-part="background"></span>
    <span class="content" data-part="contentItem">
      {#if hasText}<span>{values.text}</span>{:else}
        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
      {/if}
    </span>
  </button>
  <span class="readout">radius {rawRadius < 0 ? `unset → height / 2 = ${radius}` : radius}</span>
</div>
