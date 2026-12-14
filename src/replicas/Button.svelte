<script lang="ts">
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  let down = $state(false);
  let holdTimer: ReturnType<typeof setTimeout> | undefined;
  let repeatTimer: ReturnType<typeof setInterval> | undefined;
  let held = false;
  let lastClick = 0;

  const enabled = $derived(values.enabled !== false);
  // AbstractButton.display only matters once an icon is set (icon.source / icon.name).
  const display = $derived(String(values.display ?? 'TextBesideIcon'));
  const hasIcon = $derived(Boolean(values.showIcon));
  const showIcon = $derived(hasIcon && display !== 'TextOnly');
  const showText = $derived(!hasIcon || display !== 'IconOnly');

  function clear() {
    clearTimeout(holdTimer);
    clearInterval(repeatTimer);
  }

  function press(e: PointerEvent) {
    if (!enabled || e.button !== 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    down = true;
    held = false;
    emit('pressed');
    if (values.autoRepeat) {
      // Qt: autoRepeatDelay 300 ms, then autoRepeatInterval 100 ms. Each repeat emits
      // pressed/released/clicked, and pressAndHold is never emitted.
      holdTimer = setTimeout(() => {
        repeatTimer = setInterval(() => {
          emit('released');
          emit('clicked');
          emit('pressed');
        }, 100);
      }, 300);
    } else {
      holdTimer = setTimeout(() => {
        held = true;
        emit('pressAndHold');
      }, 800);
    }
  }

  function release(e: PointerEvent) {
    if (!down) return;
    clear();
    down = false;
    const el = e.currentTarget as HTMLElement;
    const r = el.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    emit('released');
    if (!inside) return;
    if (held) return; // a handled long press does not click
    if (values.checkable) {
      values.checked = !values.checked;
      emit('toggled', `checked: ${values.checked}`);
    }
    emit('clicked');
    const now = performance.now();
    if (now - lastClick < 400) emit('doubleClicked');
    lastClick = now;
  }

  function cancel() {
    if (!down) return;
    clear();
    down = false;
    emit('canceled');
  }

  function key(e: KeyboardEvent) {
    if (!enabled || (e.key !== ' ' && e.key !== 'Enter')) return;
    e.preventDefault();
    emit('pressed');
    emit('released');
    if (values.checkable) {
      values.checked = !values.checked;
      emit('toggled', `checked: ${values.checked}`);
    }
    emit('clicked');
  }
</script>

<button
  type="button"
  class="qt-button"
  class:down
  class:flat={values.flat}
  class:highlighted={values.highlighted}
  class:checked={values.checkable && values.checked}
  class:disabled={!enabled}
  class:under={hasIcon && display === 'TextUnderIcon'}
  aria-pressed={values.checkable ? Boolean(values.checked) : undefined}
  aria-disabled={!enabled}
  onpointerdown={press}
  onpointerup={release}
  onpointercancel={cancel}
  onkeydown={key}
>
  <span class="bg" data-part="background"></span>
  <span class="content" data-part="contentItem">
    {#if showIcon}
      <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6.1L12 16.6 6.6 19.6l1.2-6.1L3.3 9.3l6.1-.7z" />
      </svg>
    {/if}
    {#if showText}<span>{values.text}</span>{/if}
  </span>
</button>
