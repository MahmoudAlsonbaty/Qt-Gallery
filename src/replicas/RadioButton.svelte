<script lang="ts">
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  // The configured RadioButton sits in a column with two siblings, so autoExclusive can be seen.
  let siblings = $state([false, false]);
  let down = $state(-1);

  const enabled = $derived(values.enabled !== false);
  const checkable = $derived(values.checkable !== false);
  // AbstractButton.down is writable: setting it forces the pressed look.
  const forcedDown = $derived(Boolean(values.down));
  const mirrored = $derived(Boolean(values['LayoutMirroring.enabled']));
  const spacing = $derived(Number(values.spacing ?? 6));
  const fontPx = $derived(Number(values['font.pixelSize'] ?? 14));
  const exclusive = $derived(values.autoExclusive !== false);

  function activate(i: number) {
    if (i === 0) {
      if (!checkable) {
        emit('clicked');
        return;
      }
      // A checked RadioButton does not uncheck itself when clicked (unless autoExclusive is off).
      if (values.checked && exclusive) {
        emit('clicked');
        return;
      }
      values.checked = !values.checked;
      emit('toggled', `checked: ${values.checked}`);
      emit('clicked');
      if (values.checked && exclusive) siblings = [false, false];
    } else {
      const s = i - 1;
      if (siblings[s] && exclusive) return;
      siblings[s] = !siblings[s];
      if (siblings[s] && exclusive) {
        siblings[1 - s] = false;
        if (values.checked) {
          values.checked = false;
          emit('toggled', 'checked: false');
        }
      }
    }
  }

  function press(e: PointerEvent, i: number) {
    if (e.button !== 0 || (i === 0 && !enabled)) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    down = i;
  }
  function release(e: PointerEvent, i: number) {
    if (down !== i) return;
    down = -1;
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) activate(i);
  }
  function key(e: KeyboardEvent, i: number) {
    if (e.key !== ' ' || (i === 0 && !enabled)) return;
    e.preventDefault();
    activate(i);
  }

  const items = $derived([
    { text: String(values.text ?? ''), on: Boolean(values.checked), main: true, enabled },
    { text: 'Sibling B', on: siblings[0], main: false, enabled: true },
    { text: 'Sibling C', on: siblings[1], main: false, enabled: true },
  ]);
</script>

<div class="qt-radio-col" class:mirrored>
  {#each items as item, i}
    <div
      class="qt-radio"
      class:sibling={!item.main}
      class:down={down === i || (i === 0 && forcedDown)}
      class:mirrored
      style:--spacing="{i === 0 ? spacing : 6}px"
      style:font-size="{i === 0 ? fontPx : 14}px"
      class:on={item.on}
      class:disabled={!item.enabled}
      role="radio"
      aria-checked={item.on}
      tabindex={item.enabled ? 0 : -1}
      onpointerdown={(e) => press(e, i)}
      onpointerup={(e) => release(e, i)}
      onpointercancel={() => (down = -1)}
      onkeydown={(e) => key(e, i)}
    >
      <span class="indicator ring" data-part={item.main ? 'indicator' : undefined}><i></i></span>
      <span class="label" data-part={item.main ? 'contentItem' : undefined}>{item.text}</span>
    </div>
  {/each}
</div>
