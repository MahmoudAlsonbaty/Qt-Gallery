<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  const enabled = $derived(values.enabled !== false);
  const delay = $derived(Math.max(0, Number(values.delay ?? 300)));
  const checked = $derived(Boolean(values.checked));
  const progress = $derived(Number(values.progress ?? 0));
  const width = $derived(Number(values.width ?? 160));

  let down = $state(false);
  let raf = 0;
  let lastReported = -1;

  function setProgress(p: number) {
    const v = +Math.min(1, Math.max(0, p)).toFixed(3);
    values.progress = v;
    // Report every tenth so the console stays readable.
    const tenth = Math.floor(v * 10);
    if (tenth !== lastReported) {
      lastReported = tenth;
      emit('progressChanged', `progress: ${v.toFixed(1)}`);
    }
  }

  /** Animate progress to `target` over `ms`, then call `done`. */
  function animate(target: number, ms: number, done?: () => void) {
    cancelAnimationFrame(raf);
    const start = progress;
    const t0 = performance.now();
    const dist = Math.abs(target - start);
    const dur = ms * dist;
    if (dur <= 0) {
      setProgress(target);
      done?.();
      return;
    }
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      setProgress(start + (target - start) * k);
      if (k < 1) raf = requestAnimationFrame(tick);
      else done?.();
    };
    raf = requestAnimationFrame(tick);
  }

  let wasChecked = false;

  function press(e: PointerEvent) {
    if (!enabled || e.button !== 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    down = true;
    wasChecked = checked;
    emit('pressed');
    if (wasChecked) return; // a checked DelayButton is unchecked by a plain click
    // Qt's default transition runs progress 0 → 1 over `delay` ms while held.
    animate(1, delay, () => {
      if (!down) return;
      values.checked = true;
      emit('activated');
      emit('toggled', 'checked: true');
    });
  }
  function release(e: PointerEvent) {
    if (!down) return;
    down = false;
    emit('released');
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (wasChecked && inside) {
      values.checked = false;
      emit('toggled', 'checked: false');
    }
    // Let go too early, or just unchecked: progress runs back to 0.
    if (!values.checked) animate(0, 250);
    if (inside) emit('clicked');
  }
  $effect(() => {
    // Unchecking from the panel resets the bar, as Qt's transition does.
    if (!checked && !down && progress >= 1) animate(0, 250);
    // Checking it from the panel fills the bar straight away.
    if (checked && !down && progress < 1) animate(1, 0);
  });

  function cancel() {
    if (!down) return;
    down = false;
    emit('canceled');
    if (!values.checked) animate(0, 250);
  }
  onDestroy(() => {
    if (typeof window !== 'undefined') cancelAnimationFrame(raf);
  });
</script>

<div class="qt-delay-wrap">
  <button
    type="button"
    class="qt-button qt-delay"
    class:down
    class:checked
    class:disabled={!enabled}
    style:width="{width}px"
    style:--progress={progress}
    aria-pressed={checked}
    aria-disabled={!enabled}
    onpointerdown={press}
    onpointerup={release}
    onpointercancel={cancel}
  >
    <span class="bg" data-part="background">
      <span class="meter"><span class="meter-fill"></span></span>
    </span>
    <span class="content" data-part="contentItem">{values.text}</span>
  </button>
  <div class="readout">
    <span>progress {progress.toFixed(2)}</span>
    <span>checked {checked}</span>
    <span>hold {delay} ms</span>
  </div>
</div>
