<script lang="ts">
  import { untrack } from 'svelte';
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  const NAMES = ['Home', 'Discover', 'Activity', 'Messages', 'Settings', 'Profile'];

  const width = $derived(Number(values.width ?? 360));
  const n = $derived(Math.min(6, Math.max(1, Math.round(Number(values.tabs ?? 4)))));
  const names = $derived(NAMES.slice(0, n));
  const sizing = $derived(String(values.tabSizing ?? 'Fill'));
  const tabWidth = $derived(Number(values.tabWidth ?? 120));
  const spacing = $derived(Number(values.spacing ?? 1));
  const footer = $derived(values.position === 'Footer');
  const fontPx = $derived(Number(values['font.pixelSize'] ?? 14));
  const enabled = $derived(values.enabled !== false);
  const current = $derived(Math.min(n - 1, Math.max(0, Math.round(Number(values.currentIndex ?? 0)))));

  // Fill: Qt divides the available width equally between tabs without an explicit width.
  const fillWidth = $derived((width - spacing * (n - 1)) / n);

  let strip: HTMLDivElement | undefined = $state();
  let contentWidth = $state(0);
  $effect(() => {
    // Re-measure whenever anything that changes the tabs' widths changes.
    void width; void n; void sizing; void tabWidth; void spacing; void fontPx;
    queueMicrotask(() => {
      if (strip) contentWidth = strip.scrollWidth;
    });
  });
  const flickable = $derived(contentWidth > width + 0.5);

  let lastN = untrack(() => n);
  $effect(() => {
    const c = n;
    untrack(() => {
      if (c !== lastN) emit('countChanged', `count: ${c}`);
      lastN = c;
      if (Number(values.currentIndex) > c - 1) values.currentIndex = c - 1;
    });
  });

  function pick(i: number) {
    if (!enabled) return;
    emit('clicked', `TabButton "${names[i]}"`);
    if (i === current) return;
    values.currentIndex = i;
    emit('currentIndexChanged', `currentIndex: ${i}`);
  }

  // Keep the current tab in view, as the ListView inside TabBar does.
  $effect(() => {
    const i = current;
    void sizing; void width;
    queueMicrotask(() => {
      const el = strip?.children[i] as HTMLElement | undefined;
      if (!strip || !el) return;
      const l = el.offsetLeft;
      const r = l + el.offsetWidth;
      if (l < strip.scrollLeft) strip.scrollTo({ left: l, behavior: 'smooth' });
      else if (r > strip.scrollLeft + strip.clientWidth) strip.scrollTo({ left: r - strip.clientWidth, behavior: 'smooth' });
    });
  });

  // Drag to flick, for a mouse as well as touch.
  let dragFrom = 0;
  let scrollFrom = 0;
  let dragging = $state(false);
  let moved = false;
  function down(e: PointerEvent) {
    if (!flickable || e.button !== 0) return;
    dragging = true;
    moved = false;
    dragFrom = e.clientX;
    scrollFrom = strip?.scrollLeft ?? 0;
  }
  function move(e: PointerEvent) {
    if (!dragging || !strip) return;
    const dx = e.clientX - dragFrom;
    if (Math.abs(dx) > 4 && !moved) {
      moved = true;
      strip.setPointerCapture(e.pointerId);
    }
    if (moved) strip.scrollLeft = scrollFrom - dx;
  }
  function up() {
    dragging = false;
  }
  function tabClick(e: MouseEvent, i: number) {
    if (moved) {
      e.preventDefault();
      moved = false;
      return;
    }
    pick(i);
  }
  function key(e: KeyboardEvent) {
    if (e.key === 'ArrowRight' && current < n - 1) pick(current + 1);
    else if (e.key === 'ArrowLeft' && current > 0) pick(current - 1);
    else return;
    e.preventDefault();
  }

  const tabStyle = (i: number) =>
    sizing === 'Fill' ? `width:${fillWidth}px` : sizing === 'Fixed' ? `width:${tabWidth}px` : '';
</script>

<div class="qt-tabbar-wrap" class:footer>
  <div class="frame" style:width="{width}px">
    <div class="qt-tabbar" class:footer class:disabled={!enabled} class:flickable style:font-size="{fontPx}px">
      <span class="bg" data-part="background"></span>
      <div
        class="strip"
        class:dragging
        bind:this={strip}
        data-part="contentItem"
        role="tablist"
        tabindex="-1"
        style:gap="{spacing}px"
        onpointerdown={down}
        onpointermove={move}
        onpointerup={up}
        onpointercancel={up}
        onkeydown={key}
      >
        {#each names as name, i}
          <button
            type="button"
            class="qt-tabbutton"
            class:checked={i === current}
            role="tab"
            aria-selected={i === current}
            disabled={!enabled}
            data-part={i === 0 ? 'delegate' : undefined}
            style={tabStyle(i)}
            onclick={(e) => tabClick(e, i)}
          >
            <span class="tbg"></span>
            <span class="label">{name}</span>
          </button>
        {/each}
      </div>
    </div>
    <div class="page">
      <b>{names[current]}</b>
      <span>StackLayout page {current + 1} of {n}</span>
    </div>
  </div>
  <div class="readout">
    <span>
      {#if sizing === 'Fill'}each tab {Math.round(fillWidth * 10) / 10}px = ({width} − {spacing} × {n - 1}) / {n}
      {:else if sizing === 'Fixed'}each tab {tabWidth}px
      {:else}each tab fits its text{/if}
    </span>
    <span class:on={flickable}>contentWidth {Math.round(contentWidth)} {flickable ? '>' : '≤'} width {width}{flickable ? ' · flickable' : ''}</span>
  </div>
</div>
