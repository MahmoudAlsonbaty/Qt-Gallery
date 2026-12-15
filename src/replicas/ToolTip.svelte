<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  const text = $derived(String(values.text ?? ''));
  const delay = $derived(Math.max(0, Number(values.delay ?? 0)));
  const timeout = $derived(Number(values.timeout ?? -1));
  const showOn = $derived(String(values.showOn ?? 'Hover'));
  const placement = $derived(String(values.placement ?? 'Above'));
  const fontPx = $derived(Number(values['font.pixelSize'] ?? 14));
  const padding = $derived(Number(values.padding ?? 6));
  const maxWidth = $derived(Number(values.maxWidth ?? 0));

  let hovered = $state(false);
  let pressed = $state(false);
  let shown = $state(false);
  let timedOut = $state(false);
  let delayTimer: ReturnType<typeof setTimeout> | undefined;
  let hideTimer: ReturnType<typeof setTimeout> | undefined;
  /** Progress through the current wait, for the little timeline under the button. */
  let phase = $state<'idle' | 'delay' | 'shown'>('idle');
  let phaseStart = $state(0);
  let now = $state(0);
  let raf = 0;

  // `visible` is bound to one of these in the snippet.
  const wanted = $derived(showOn === 'Always' ? true : showOn === 'Pressed' ? pressed : hovered);

  function tick() {
    now = performance.now();
    raf = requestAnimationFrame(tick);
  }
  function open() {
    if (shown) return;
    emit('aboutToShow');
    shown = true;
    phase = 'shown';
    phaseStart = performance.now();
    emit('opened');
    if (timeout >= 0) {
      hideTimer = setTimeout(() => {
        timedOut = true;
        close();
      }, timeout);
    }
  }
  function close() {
    clearTimeout(hideTimer);
    if (!shown) return;
    emit('aboutToHide');
    shown = false;
    phase = 'idle';
    emit('closed');
  }

  $effect(() => {
    // A new timeout or trigger gives the tip another chance after it timed out.
    void timeout; void showOn;
    timedOut = false;
  });
  $effect(() => {
    // Re-run whenever what we want, the delay or the timeout changes.
    void delay; void timeout;
    clearTimeout(delayTimer);
    if (!wanted) {
      timedOut = false;
      phase = 'idle';
      close();
      return;
    }
    if (shown || timedOut) return;
    if (delay > 0) {
      phase = 'delay';
      phaseStart = performance.now();
      delayTimer = setTimeout(open, delay);
    } else open();
  });
  $effect(() => {
    cancelAnimationFrame(raf);
    if (phase !== 'idle') raf = requestAnimationFrame(tick);
  });
  onDestroy(() => {
    clearTimeout(delayTimer);
    clearTimeout(hideTimer);
    if (typeof window !== 'undefined') cancelAnimationFrame(raf);
  });

  const elapsed = $derived(Math.max(0, now - phaseStart));
  const meter = $derived(
    phase === 'delay' ? Math.min(1, elapsed / (delay || 1)) : phase === 'shown' && timeout >= 0 ? 1 - Math.min(1, elapsed / (timeout || 1)) : phase === 'shown' ? 1 : 0,
  );
  const status = $derived(
    phase === 'delay'
      ? `waiting for delay · ${Math.round(elapsed)} / ${delay} ms`
      : phase === 'shown'
        ? timeout >= 0
          ? `visible · hides in ${Math.max(0, Math.round(timeout - elapsed))} ms`
          : 'visible · no timeout'
        : timedOut
          ? 'timed out · leave and come back to show it again'
          : showOn === 'Pressed'
            ? 'press and hold the button'
            : 'hover the button',
  );
</script>

<div class="qt-tooltip-wrap">
  <div class="host">
    <button
      type="button"
      class="qt-button"
      class:down={pressed}
      onpointerenter={() => (hovered = true)}
      onpointerleave={() => { hovered = false; pressed = false; }}
      onpointerdown={() => (pressed = true)}
      onpointerup={() => (pressed = false)}
      onfocus={() => (hovered = true)}
      onblur={() => (hovered = false)}
    >
      <span class="bg"></span>
      <span class="content">
        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6" /></svg>
        <span>Save</span>
      </span>
    </button>
    <div
      class="qt-tooltip"
      class:shown
      class:below={placement === 'Below'}
      role="tooltip"
      style:font-size="{fontPx}px"
      style:width={maxWidth > 0 ? `${maxWidth}px` : undefined}
      style:white-space={maxWidth > 0 ? 'normal' : 'nowrap'}
    >
      <span class="bg" data-part="background"></span>
      <span class="content" data-part="contentItem" style:padding="{padding}px">{text}</span>
    </div>
  </div>
  <div class="timeline">
    <span class="bar" class:delay={phase === 'delay'} class:shown={phase === 'shown'}><i style:width="{meter * 100}%"></i></span>
    <span class="readout">{status}</span>
  </div>
</div>
