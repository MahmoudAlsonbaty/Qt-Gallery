<script lang="ts">
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  // -1 in the panel means "not set", so the side falls back to the more general property.
  const n = (k: string) => Number(values[k] ?? -1);
  const set = (v: number) => v >= 0;
  const padding = $derived(Math.max(0, n('padding')));
  const hPad = $derived(set(n('horizontalPadding')) ? n('horizontalPadding') : padding);
  const vPad = $derived(set(n('verticalPadding')) ? n('verticalPadding') : padding);
  // Qt's precedence: leftPadding > horizontalPadding > padding (and the same for the other sides).
  const left = $derived(set(n('leftPadding')) ? n('leftPadding') : hPad);
  const right = $derived(set(n('rightPadding')) ? n('rightPadding') : hPad);
  const top = $derived(set(n('topPadding')) ? n('topPadding') : vPad);
  const bottom = $derived(set(n('bottomPadding')) ? n('bottomPadding') : vPad);

  const enabled = $derived(values.enabled !== false);
  const clip = $derived(Boolean(values.clip));
  const color = $derived(
    values['palette.window'] && String(values['palette.window']).toLowerCase() !== '#ffffff' ? String(values['palette.window']) : undefined,
  );

  // contentWidth/Height default to the content's implicit size; setting them overrides it.
  let measuredW = $state(0);
  let measuredH = $state(0);
  const contentWidth = $derived(set(n('contentWidth')) ? n('contentWidth') : measuredW);
  const contentHeight = $derived(set(n('contentHeight')) ? n('contentHeight') : measuredH);
  const implicitWidth = $derived(Math.round(contentWidth + left + right));
  const implicitHeight = $derived(Math.round(contentHeight + top + bottom));

  let lastW = -1;
  let lastAvail = -1;
  $effect(() => {
    if (!measuredW) return;
    if (implicitWidth !== lastW) {
      if (lastW !== -1) emit('implicitWidthChanged', `implicitWidth: ${implicitWidth}`);
      lastW = implicitWidth;
    }
    const avail = Math.round(contentWidth);
    if (avail !== lastAvail) {
      if (lastAvail !== -1) emit('availableWidthChanged', `availableWidth: ${avail}`);
      lastAvail = avail;
    }
  });
</script>

<div class="qt-pane-wrap">
  <div
    class="qt-pane"
    class:clip
    class:disabled={!enabled}
    style:width="{implicitWidth}px"
    style:height="{implicitHeight}px"
    style:--pane-bg={color}
  >
    <span class="bg" data-part="background"></span>
    <span class="pad" style:inset="{top}px {right}px {bottom}px {left}px"></span>
    <div
      class="content"
      data-part="contentItem"
      style:left="{left}px"
      style:top="{top}px"
      style:width="{contentWidth}px"
      style:height="{contentHeight}px"
    >
      <div class="column" bind:clientWidth={measuredW} bind:clientHeight={measuredH}>
        <span class="title">Account</span>
        <span class="sub">Signed in as alex@example.com</span>
        <span class="fake-btn">Sign out</span>
      </div>
    </div>
  </div>
  <span class="readout">
    implicitWidth {implicitWidth} = {left} + contentWidth {Math.round(contentWidth)} + {right}
  </span>
</div>
