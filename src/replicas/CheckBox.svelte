<script lang="ts">
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  let down = $state(false);
  const enabled = $derived(values.enabled !== false);
  const checkable = $derived(values.checkable !== false);
  // AbstractButton.down is writable: setting it forces the pressed look.
  const forcedDown = $derived(Boolean(values.down));
  const mirrored = $derived(Boolean(values['LayoutMirroring.enabled']));
  const spacing = $derived(Number(values.spacing ?? 6));
  const fontPx = $derived(Number(values['font.pixelSize'] ?? 14));
  const state = $derived(String(values.checkState ?? 'Unchecked'));

  /** Qt's CheckBox.nextCheckState(): tristate cycles through PartiallyChecked, otherwise it skips it. */
  function next(s: string) {
    if (values.tristate) return s === 'Unchecked' ? 'PartiallyChecked' : s === 'PartiallyChecked' ? 'Checked' : 'Unchecked';
    return s === 'Checked' ? 'Unchecked' : 'Checked';
  }

  function activate() {
    if (!checkable) {
      // checkable: false keeps the state; the click still happens.
      emit('clicked');
      return;
    }
    const before = state;
    const after = next(before);
    values.checkState = after;
    if ((before === 'Checked') !== (after === 'Checked')) emit('toggled', `checked: ${after === 'Checked'}`);
    emit('checkStateChanged', `checkState: Qt.${after}`);
    emit('clicked');
  }

  function press(e: PointerEvent) {
    if (!enabled || e.button !== 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    down = true;
  }
  function release(e: PointerEvent) {
    if (!down) return;
    down = false;
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) activate();
  }
  function key(e: KeyboardEvent) {
    if (!enabled || e.key !== ' ') return;
    e.preventDefault();
    activate();
  }
</script>

<div
  class="qt-check"
  class:down={down || forcedDown}
  class:mirrored
  style:--spacing="{spacing}px"
  style:font-size="{fontPx}px"
  class:on={state === 'Checked'}
  class:partial={state === 'PartiallyChecked'}
  class:disabled={!enabled}
  role="checkbox"
  aria-checked={state === 'PartiallyChecked' ? 'mixed' : state === 'Checked'}
  aria-disabled={!enabled}
  tabindex={enabled ? 0 : -1}
  onpointerdown={press}
  onpointerup={release}
  onpointercancel={() => (down = false)}
  onkeydown={key}
>
  <span class="indicator box" data-part="indicator">
    {#if state === 'Checked'}
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
    {:else if state === 'PartiallyChecked'}
      <i class="dash"></i>
    {/if}
  </span>
  <span class="label" data-part="contentItem">{values.text}</span>
</div>
