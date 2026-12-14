<script lang="ts">
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  const n = (k: string) => Number(values[k] ?? -1);
  const isSet = (v: number) => v >= 0;
  const padding = $derived(Math.max(0, n('padding')));
  const hPad = $derived(isSet(n('horizontalPadding')) ? n('horizontalPadding') : padding);
  const vPad = $derived(isSet(n('verticalPadding')) ? n('verticalPadding') : padding);

  const enabled = $derived(values.enabled !== false);
  const border = $derived(
    values['palette.mid'] && String(values['palette.mid']).toLowerCase() !== '#bdbebf' ? String(values['palette.mid']) : undefined,
  );

  let measuredW = $state(0);
  let measuredH = $state(0);
  const implicitWidth = $derived(Math.round(measuredW + 2 * hPad));
  const implicitHeight = $derived(Math.round(measuredH + 2 * vPad));

  let lastW = -1;
  $effect(() => {
    if (!measuredW) return;
    if (implicitWidth !== lastW) {
      if (lastW !== -1) emit('implicitWidthChanged', `implicitWidth: ${implicitWidth}`);
      lastW = implicitWidth;
    }
  });

  let wifi = $state(true);
  let bt = $state(false);
</script>

<div class="qt-frame-wrap">
  <div
    class="qt-frame"
    class:disabled={!enabled}
    style:width="{implicitWidth}px"
    style:height="{implicitHeight}px"
    style:--frame-border={border}
  >
    <span class="bg" data-part="background"></span>
    <div class="content" data-part="contentItem" style:left="{hPad}px" style:top="{vPad}px" style:width="{measuredW}px" style:height="{measuredH}px">
      <div class="column" bind:clientWidth={measuredW} bind:clientHeight={measuredH}>
        <label class="row"><input type="checkbox" bind:checked={wifi} disabled={!enabled} /> Wi-Fi</label>
        <label class="row"><input type="checkbox" bind:checked={bt} disabled={!enabled} /> Bluetooth</label>
      </div>
    </div>
  </div>
  <span class="readout">implicitWidth {implicitWidth} = {hPad} + {Math.round(measuredW)} + {hPad}</span>
</div>
