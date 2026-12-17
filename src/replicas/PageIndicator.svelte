<script lang="ts">
  import { untrack } from 'svelte';
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  const count = $derived(Math.max(0, Math.round(Number(values.count ?? 0))));
  const current = $derived(Math.min(Math.max(0, count - 1), Math.max(0, Math.round(Number(values.currentIndex ?? 0)))));
  const interactive = $derived(Boolean(values.interactive));
  const spacing = $derived(Number(values.spacing ?? 6));
  const padding = $derived(Number(values.padding ?? 6));
  const dot = $derived(Number(values.dotSize ?? 8));
  const enabled = $derived(values.enabled !== false);
  const hidden = $derived(Boolean(values.hideWhenSingle) && count <= 1);

  let pressedDot = $state(-1);
  const hues = [152, 210, 280, 30, 340, 190, 100, 250, 0, 60, 170, 300];

  function setCurrent(i: number, why: string) {
    if (i === current || i < 0 || i >= count) return;
    values.currentIndex = i;
    emit('currentIndexChanged', `currentIndex: ${i} (${why})`);
  }

  let lastCount = untrack(() => count);
  $effect(() => {
    const c = count;
    untrack(() => {
      if (c !== lastCount) emit('countChanged', `count: ${c}`);
      lastCount = c;
      if (Number(values.currentIndex) > Math.max(0, c - 1)) values.currentIndex = Math.max(0, c - 1);
    });
  });

  // Dragging the pages, as a SwipeView would.
  let dragX = $state(0);
  let dragging = $state(false);
  let startX = 0;
  let viewW = $state(300);
  function down(e: PointerEvent) {
    if (e.button !== 0 || count === 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragging = true;
    startX = e.clientX;
    dragX = 0;
  }
  function move(e: PointerEvent) {
    if (!dragging) return;
    let dx = e.clientX - startX;
    // Resist at the ends.
    if ((current === 0 && dx > 0) || (current === count - 1 && dx < 0)) dx /= 3;
    dragX = dx;
  }
  function up() {
    if (!dragging) return;
    dragging = false;
    if (dragX < -viewW / 4) setCurrent(current + 1, 'swiped');
    else if (dragX > viewW / 4) setCurrent(current - 1, 'swiped');
    dragX = 0;
  }

  function dotDown(e: PointerEvent, i: number) {
    if (!interactive || !enabled) return;
    e.stopPropagation();
    pressedDot = i;
  }
  function dotUp(i: number) {
    if (pressedDot === i) setCurrent(i, 'tapped');
    pressedDot = -1;
  }
</script>

<div class="qt-pageind-wrap">
  <div
    class="view"
    class:dragging
    bind:clientWidth={viewW}
    onpointerdown={down}
    onpointermove={move}
    onpointerup={up}
    onpointercancel={up}
    role="presentation"
  >
    <div class="strip" style:transform="translateX(calc({-current * 100}% + {dragX}px))">
      {#each Array.from({ length: count }) as _, i}
        <div class="page" style:--hue={hues[i % hues.length]}>Page {i + 1}</div>
      {/each}
      {#if count === 0}<div class="page empty">count: 0</div>{/if}
    </div>
    <div
      class="qt-pageindicator"
      class:disabled={!enabled}
      class:interactive
      class:hidden
      style:padding="{padding}px"
    >
      <span class="bg" data-part="background"></span>
      <div class="row" data-part="contentItem" style:gap="{spacing}px">
        {#each Array.from({ length: count }) as _, i}
          <span
            class="dot"
            class:current={i === current}
            class:pressed={i === pressedDot}
            data-part={i === 0 ? 'delegate' : undefined}
            style:width="{dot}px"
            style:height="{dot}px"
            role={interactive ? 'button' : undefined}
            aria-label="page {i + 1}"
            onpointerdown={(e) => dotDown(e, i)}
            onpointerup={() => dotUp(i)}
            onpointerleave={() => pressedDot === i && (pressedDot = -1)}
          ></span>
        {/each}
      </div>
    </div>
  </div>
  <div class="readout">
    <span>currentIndex <b>{current}</b> / count {count}</span>
    <span>{interactive ? 'interactive: tap a dot' : 'interactive: false · dots only show'}</span>
    {#if hidden}<span>hidden: count ≤ 1</span>{/if}
  </div>
</div>
