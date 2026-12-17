<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  // Simplified stand-ins for the freedesktop theme icons the snippet names.
  const ICONS: Record<string, string> = {
    'document-save': '<path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6" />',
    'edit-cut': '<circle cx="6" cy="7" r="2.5" /><circle cx="6" cy="17" r="2.5" /><path d="M8.2 8.3L20 18M8.2 15.7L20 6" />',
    'edit-copy': '<path d="M9 9h10v11H9zM5 15V4h10" />',
    'format-text-bold': '<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z" />',
  };

  const text = $derived(String(values.text ?? ''));
  const iconName = $derived(String(values.iconName ?? 'none'));
  const hasIcon = $derived(iconName !== 'none' && ICONS[iconName] !== undefined);
  const display = $derived(String(values.display ?? 'TextBesideIcon'));
  const iconW = $derived(Number(values['icon.width'] ?? 24));
  const iconH = $derived(Number(values['icon.height'] ?? 24));
  const spacing = $derived(Number(values.spacing ?? 6));
  const padding = $derived(Number(values.padding ?? 6));
  const fontPx = $derived(Number(values['font.pixelSize'] ?? 14));
  const enabled = $derived(values.enabled !== false);
  const focusPolicy = $derived(String(values.focusPolicy ?? 'TabFocus'));
  const tabFocus = $derived(focusPolicy === 'TabFocus' || focusPolicy === 'StrongFocus');
  const clickFocus = $derived(focusPolicy === 'ClickFocus' || focusPolicy === 'StrongFocus');

  const showIcon = $derived(hasIcon && display !== 'TextOnly');
  const showText = $derived(text.length > 0 && (display !== 'IconOnly' || !hasIcon));

  let down = $state(false);
  let clicks = $state(0);
  let btn: HTMLButtonElement | undefined = $state();
  let buttonFocused = $state(false);
  let fieldFocused = $state(false);
  let fieldText = $state('');

  let holdTimer: ReturnType<typeof setTimeout> | undefined;
  let repeatTimer: ReturnType<typeof setInterval> | undefined;
  let held = false;
  let repeated = $state(false);

  function stopTimers() {
    clearTimeout(holdTimer);
    clearInterval(repeatTimer);
  }
  onDestroy(stopTimers);

  function toggle() {
    if (!values.checkable) return;
    values.checked = !values.checked;
    emit('toggled', `checked: ${values.checked}`);
  }
  function click() {
    clicks++;
    emit('clicked');
  }

  function onDown(e: PointerEvent) {
    if (!enabled || e.button !== 0) return;
    // A click only takes focus with ClickFocus or StrongFocus. Otherwise keep it where it is.
    if (!clickFocus) e.preventDefault();
    else btn?.focus();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    down = true;
    held = false;
    repeated = false;
    emit('pressed');
    if (values.autoRepeat) {
      holdTimer = setTimeout(() => {
        repeated = true;
        repeatTimer = setInterval(() => {
          emit('released');
          click();
          emit('pressed');
        }, Math.max(20, Number(values.autoRepeatInterval ?? 100)));
      }, Math.max(0, Number(values.autoRepeatDelay ?? 300)));
    } else {
      holdTimer = setTimeout(() => {
        held = true;
        emit('pressAndHold');
      }, 800);
    }
  }
  function onUp(e: PointerEvent) {
    if (!down) return;
    stopTimers();
    down = false;
    emit('released');
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside || held) return;
    toggle();
    click();
  }
  function onCancel() {
    stopTimers();
    if (down) {
      down = false;
      emit('canceled');
    }
  }
  function onKey(e: KeyboardEvent) {
    if (!enabled || (e.key !== ' ' && e.key !== 'Enter')) return;
    e.preventDefault();
    emit('pressed');
    emit('released');
    toggle();
    click();
  }

  // autoExclusive needs siblings: two extra checkable buttons to show it.
  let sibling = $state(-1);
  const exclusive = $derived(Boolean(values.checkable && values.autoExclusive));
  function pickSibling(i: number) {
    if (!enabled) return;
    if (exclusive) {
      sibling = i;
      if (values.checked) {
        values.checked = false;
        emit('toggled', 'checked: false');
      }
    } else {
      sibling = sibling === i ? -1 : i;
    }
  }
  $effect(() => {
    if (exclusive && values.checked) sibling = -1;
  });
</script>

<div class="qt-toolbtn-wrap">
  <div class="bar">
    <button
      bind:this={btn}
      type="button"
      class="qt-toolbutton"
      class:down
      class:checked={values.checkable && values.checked}
      class:disabled={!enabled}
      class:under={display === 'TextUnderIcon' && showIcon && showText}
      tabindex={tabFocus ? 0 : -1}
      aria-label={text || iconName}
      aria-pressed={values.checkable ? Boolean(values.checked) : undefined}
      aria-disabled={!enabled}
      style:padding="{padding}px"
      style:font-size="{fontPx}px"
      style:--tb-gap="{spacing}px"
      onpointerdown={onDown}
      onpointerup={onUp}
      onpointercancel={onCancel}
      onkeydown={onKey}
      onfocus={() => (buttonFocused = true)}
      onblur={() => (buttonFocused = false)}
    >
      <span class="bg" data-part="background"></span>
      <span class="content" data-part="contentItem">
        {#if showIcon}
          <svg class="icon" style:width="{iconW}px" style:height="{iconH}px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{@html ICONS[iconName]}</svg>
        {/if}
        {#if showText}<span>{text}</span>{/if}
      </span>
    </button>
    {#if values.checkable}
      {#each ['format-text-bold', 'edit-copy'] as name, i}
        <button
          type="button"
          class="qt-toolbutton sibling"
          class:checked={sibling === i}
          class:disabled={!enabled}
          tabindex="-1"
          aria-label="sibling {i + 1}"
          onpointerdown={(e) => e.preventDefault()}
          onclick={() => pickSibling(i)}
        >
          <span class="bg"></span>
          <span class="content"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{@html ICONS[name]}</svg></span>
        </button>
      {/each}
    {/if}
    <span class="sep"></span>
    <input
      class="field"
      placeholder="Type here, then click"
      bind:value={fieldText}
      onfocus={() => (fieldFocused = true)}
      onblur={() => (fieldFocused = false)}
    />
  </div>
  <div class="readout">
    <span class:on={fieldFocused}>field focus: {fieldFocused}</span>
    <span class:on={buttonFocused}>button activeFocus: {buttonFocused}</span>
    <span>clicked × {clicks}</span>
    {#if values.autoRepeat}<span>{down && repeated ? 'repeating…' : `repeat after ${values.autoRepeatDelay} ms`}</span>{/if}
  </div>
</div>
