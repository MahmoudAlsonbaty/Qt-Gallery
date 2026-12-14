<script lang="ts">
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  const from = $derived(Math.round(Number(values.from ?? 0)));
  const to = $derived(Math.round(Number(values.to ?? 99)));
  const step = $derived(Math.max(1, Math.round(Number(values.stepSize ?? 1))));
  const value = $derived(Math.round(Number(values.value ?? 0)));
  const enabled = $derived(values.enabled !== false);
  const fontPx = $derived(Number(values['font.pixelSize'] ?? 14));
  // `decimals` is not a Qt property: it drives the textFromValue/valueFromText pair in the snippet.
  const decimals = $derived(Math.max(0, Math.round(Number(values.decimals ?? 0))));
  const scale = $derived(10 ** decimals);
  const textFromValue = (v: number) => (v / scale).toFixed(decimals);
  const valueFromText = (t: string) => Math.round(parseFloat(t) * scale);
  const lo = $derived(Math.min(from, to));
  const hi = $derived(Math.max(from, to));

  // Without wrap, an indicator is disabled at the end of the range.
  const canUp = $derived(enabled && (Boolean(values.wrap) || value < hi));
  const canDown = $derived(enabled && (Boolean(values.wrap) || value > lo));

  let downPart = $state<'up' | 'down' | null>(null);
  let draft = $state<string | null>(null);
  let delay: ReturnType<typeof setTimeout> | undefined;
  let repeat: ReturnType<typeof setInterval> | undefined;

  function commit(v: number) {
    let nv = v;
    if (values.wrap) {
      if (nv > hi) nv = lo;
      else if (nv < lo) nv = hi;
    }
    nv = Math.min(hi, Math.max(lo, nv));
    if (nv === value) return;
    values.value = nv;
    emit('valueModified', `value: ${nv}`);
    emit('valueChanged', `value: ${nv}`);
  }
  const increase = () => commit(value + step);
  const decrease = () => commit(value - step);

  function stop() {
    clearTimeout(delay);
    clearInterval(repeat);
    downPart = null;
  }
  // Holding an indicator auto-repeats, like Qt's: 300 ms delay, then every 100 ms.
  function press(e: PointerEvent, part: 'up' | 'down') {
    if (e.button !== 0 || !(part === 'up' ? canUp : canDown)) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    downPart = part;
    const act = part === 'up' ? increase : decrease;
    act();
    delay = setTimeout(() => (repeat = setInterval(act, 100)), 300);
  }

  function key(e: KeyboardEvent) {
    if (!enabled) return;
    if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); increase(); }
    else if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); decrease(); }
    else if (e.key === 'Enter' && draft !== null) {
      const n = valueFromText(draft);
      draft = null;
      if (!Number.isNaN(n)) commit(n);
    } else if (e.key === 'Escape') draft = null;
  }
  function wheel(e: WheelEvent) {
    if (!enabled || !values.wheelEnabled) return;
    e.preventDefault();
    if (e.deltaY < 0) increase();
    else decrease();
  }
  function blur() {
    if (draft === null) return;
    const n = valueFromText(draft);
    draft = null;
    if (!Number.isNaN(n)) commit(n);
  }
  function typed(t: string) {
    draft = t;
    // SpinBox.live (6.6+): an editable SpinBox updates value on every keystroke.
    if (values.live) {
      const n = valueFromText(t);
      if (!Number.isNaN(n) && n >= lo && n <= hi) commit(n);
    }
  }
  const displayText = $derived(textFromValue(value));
</script>

<div class="qt-spin-wrap">
<div class="qt-spinbox" class:disabled={!enabled} style:font-size="{fontPx}px" onwheel={wheel} role="group" aria-label="SpinBox">
  <span class="bg" data-part="background"></span>
  <button
    type="button"
    class="ind down-ind"
    class:down={downPart === 'down'}
    disabled={!canDown}
    tabindex="-1"
    aria-label="Decrease"
    data-part="down.indicator"
    onpointerdown={(e) => press(e, 'down')}
    onpointerup={stop}
    onpointercancel={stop}
  ><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12" /></svg></button>
  <span class="field-wrap" data-part="contentItem"><input
    class="field"
    role="spinbutton"
    aria-valuemin={lo}
    aria-valuemax={hi}
    aria-valuenow={value}
    readonly={!values.editable}
    disabled={!enabled}
    value={draft ?? displayText}
    inputmode={decimals ? 'decimal' : 'numeric'}
    oninput={(e) => typed(e.currentTarget.value)}
    onkeydown={key}
    onblur={blur}
  /></span>
  <button
    type="button"
    class="ind up-ind"
    class:down={downPart === 'up'}
    disabled={!canUp}
    tabindex="-1"
    aria-label="Increase"
    data-part="up.indicator"
    onpointerdown={(e) => press(e, 'up')}
    onpointerup={stop}
    onpointercancel={stop}
  ><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12" /></svg></button>
</div>
<span class="readout">value {value} · displayText "{displayText}"</span>
</div>
