<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  const from = $derived(Number(values.from ?? 0));
  const to = $derived(Number(values.to ?? 1));
  const indeterminate = $derived(Boolean(values.indeterminate));
  const enabled = $derived(values.enabled !== false);
  const mirrored = $derived(Boolean(values['LayoutMirroring.enabled']));
  const width = $derived(Number(values.width ?? 200));
  const barColor = $derived(values['palette.dark'] && String(values['palette.dark']).toLowerCase() !== '#353637' ? String(values['palette.dark']) : undefined);

  // Qt's ProgressBar.position: (value - from) / (to - from), clamped to 0..1.
  const position = $derived.by(() => {
    const range = to - from;
    if (!range) return 0;
    return Math.min(1, Math.max(0, (Number(values.value ?? 0) - from) / range));
  });
  const visualPosition = $derived(mirrored ? 1 - position : position);

  // A pretend download, so you can watch value climb from `from` to `to`.
  let timer: ReturnType<typeof setInterval> | undefined;
  let running = $state(false);
  function simulate() {
    if (running) return stop();
    running = true;
    values.value = from;
    emit('valueChanged', `value: ${from}`);
    let step = 0;
    timer = setInterval(() => {
      step++;
      const v = +(from + ((to - from) * step) / 40).toFixed(3);
      values.value = v;
      if (step % 4 === 0 || step === 40) emit('valueChanged', `value: ${+v.toFixed(2)}`);
      if (step >= 40) stop();
    }, 75);
  }
  function stop() {
    clearInterval(timer);
    running = false;
  }
  onDestroy(stop);
</script>

<div class="qt-progress-wrap">
  <div
    class="qt-progress"
    class:indeterminate
    class:mirrored
    class:disabled={!enabled}
    style:width="{width}px"
    style:--bar-color={barColor}
    role="progressbar"
    aria-valuemin={from}
    aria-valuemax={to}
    aria-valuenow={indeterminate ? undefined : Number(values.value)}
  >
    <div class="track" data-part="background">
      <div class="bar" data-part="contentItem" style={indeterminate ? '' : `width:${position * 100}%`}></div>
    </div>
    <span class="pct">
      {indeterminate ? 'indeterminate: position is ignored' : `position ${position.toFixed(2)} · visualPosition ${visualPosition.toFixed(2)}`}
    </span>
  </div>
  <button type="button" class="qt-demo-btn" onclick={simulate}>{running ? '■ Stop' : '▶ Simulate a download'}</button>
</div>
