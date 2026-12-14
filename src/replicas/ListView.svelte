<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  const DOTS = ['#41cd52', '#5aa8ff', '#a58bff', '#ff7ab6', '#f5b544', '#4fd1c5'];

  const count = $derived(Math.max(0, Math.round(Number(values.model ?? 0))));
  const size = $derived(Number(values.delegateSize ?? 48));
  const spacing = $derived(Number(values.spacing ?? 0));
  const horizontal = $derived(values.orientation === 'Horizontal');
  const stride = $derived(size + spacing);
  const viewW = $derived(horizontal ? 380 : 260);
  const viewH = $derived(horizontal ? 96 : 300);
  const viewLen = $derived(horizontal ? viewW : viewH);
  const contentLen = $derived(count ? count * size + (count - 1) * spacing : 0);
  const maxPos = $derived(Math.max(0, contentLen - viewLen));
  const bounds = $derived(String(values.boundsBehavior ?? 'DragAndOvershootBounds'));
  const snapMode = $derived(String(values.snapMode ?? 'NoSnap'));
  const interactive = $derived(values.interactive !== false);
  const current = $derived(Math.round(Number(values.currentIndex ?? 0)));
  const follows = $derived(values.highlightFollowsCurrentItem !== false);
  const moveDuration = $derived(Number(values.highlightMoveDuration ?? 250));

  /** contentY (or contentX when horizontal). */
  let pos = $state(0);
  let dragging = $state(false);
  let pressedIndex = $state(-1);
  let raf = 0;
  let moving = false;

  const canDragOver = $derived(bounds === 'DragOverBounds' || bounds === 'DragAndOvershootBounds');
  const canOvershoot = $derived(bounds === 'OvershootBounds' || bounds === 'DragAndOvershootBounds');

  // Keep the view in range when the model or sizes shrink.
  $effect(() => {
    if (!dragging && !raf && (pos > maxPos || pos < 0)) pos = Math.min(Math.max(pos, 0), maxPos);
  });

  function startMoving() {
    if (!moving) {
      moving = true;
      emit('movementStarted');
    }
  }
  function endMoving() {
    if (moving) {
      moving = false;
      emit('movementEnded', `contentY: ${Math.round(pos)}`);
    }
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function animateTo(target: number, ms = 280) {
    stop();
    const startPos = pos;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      pos = startPos + (target - startPos) * (1 - Math.pow(1 - k, 3));
      if (k < 1) raf = requestAnimationFrame(tick);
      else {
        raf = 0;
        endMoving();
      }
    };
    raf = requestAnimationFrame(tick);
  }

  function snapTarget(p: number, dir: number, startIndex: number) {
    if (snapMode === 'SnapOneItem') {
      const idx = startIndex + (dir > 0 ? 1 : dir < 0 ? -1 : 0);
      return Math.min(Math.max(idx * stride, 0), maxPos);
    }
    if (snapMode === 'SnapToItem') return Math.min(Math.max(Math.round(p / stride) * stride, 0), maxPos);
    return Math.min(Math.max(p, 0), maxPos);
  }

  function settle(velocity: number, startIndex: number) {
    // Flick with deceleration, then snap / spring back into bounds.
    if (snapMode !== 'NoSnap') {
      const projected = pos + velocity * 220;
      return animateTo(snapTarget(projected, Math.sign(velocity) || Math.sign(pos - startIndex * stride), startIndex));
    }
    if (Math.abs(velocity) < 0.05) {
      if (pos < 0 || pos > maxPos) return animateTo(Math.min(Math.max(pos, 0), maxPos));
      return endMoving();
    }
    emit('flickStarted');
    stop();
    let v = velocity; // px per ms
    let last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(32, t - last);
      last = t;
      v *= Math.pow(0.996, dt);
      pos += v * dt;
      const out = pos < 0 || pos > maxPos;
      if (out && !canOvershoot) {
        pos = Math.min(Math.max(pos, 0), maxPos);
        v = 0;
      }
      if (out && canOvershoot) v *= 0.7; // overshoot decays quickly
      if (Math.abs(v) > 0.02) raf = requestAnimationFrame(tick);
      else {
        raf = 0;
        emit('flickEnded');
        if (pos < 0 || pos > maxPos) animateTo(Math.min(Math.max(pos, 0), maxPos), 350);
        else endMoving();
      }
    };
    raf = requestAnimationFrame(tick);
  }

  let startPointer = 0;
  let startPos = 0;
  let moved = 0;
  let samples: { t: number; p: number }[] = [];

  function down(e: PointerEvent) {
    if (!interactive || e.button !== 0) return;
    stop();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    (e.currentTarget as HTMLElement).focus();
    dragging = true;
    moved = 0;
    startPointer = horizontal ? e.clientX : e.clientY;
    startPos = pos;
    samples = [{ t: performance.now(), p: pos }];
    const target = (e.target as HTMLElement).closest('[data-index]') as HTMLElement | null;
    pressedIndex = target ? Number(target.dataset.index) : -1;
  }

  function move(e: PointerEvent) {
    if (!dragging) return;
    const delta = startPointer - (horizontal ? e.clientX : e.clientY);
    moved = Math.max(moved, Math.abs(delta));
    if (moved < 4) return;
    pressedIndex = -1;
    startMoving();
    let p = startPos + delta;
    if (p < 0) p = canDragOver ? p * 0.45 : 0;
    if (p > maxPos) p = canDragOver ? maxPos + (p - maxPos) * 0.45 : maxPos;
    pos = p;
    const now = performance.now();
    samples.push({ t: now, p });
    samples = samples.filter((s) => now - s.t < 100);
  }

  function up() {
    if (!dragging) return;
    dragging = false;
    if (moved < 4) {
      if (pressedIndex >= 0) {
        emit('clicked', `delegate index: ${pressedIndex}`);
        setCurrent(pressedIndex);
      }
      pressedIndex = -1;
      return;
    }
    const a = samples[0];
    const b = samples[samples.length - 1];
    const v = b && a && b.t > a.t ? (b.p - a.p) / (b.t - a.t) : 0;
    settle(v, Math.round(startPos / stride));
  }

  let wheelTimer: ReturnType<typeof setTimeout> | undefined;
  function wheel(e: WheelEvent) {
    if (!interactive || maxPos <= 0) return;
    e.preventDefault();
    stop();
    startMoving();
    const d = horizontal ? e.deltaX || e.deltaY : e.deltaY;
    const before = pos;
    pos = Math.min(Math.max(pos + d, 0), maxPos);
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => {
      if (snapMode !== 'NoSnap') animateTo(snapTarget(pos, Math.sign(pos - before), Math.round(before / stride)));
      else endMoving();
    }, 140);
  }

  function setCurrent(i: number) {
    if (i === current) return;
    values.currentIndex = i;
    emit('currentIndexChanged', `currentIndex: ${i}`);
  }

  function ensureVisible(i: number) {
    const start = i * stride;
    const end = start + size;
    if (start < pos) animateTo(Math.max(0, start), 200);
    else if (end > pos + viewLen) animateTo(Math.min(maxPos, end - viewLen), 200);
  }

  // When currentIndex changes (keys, clicks or the props panel), keep it on screen.
  let lastCurrent = -1;
  $effect(() => {
    const i = current;
    if (i !== lastCurrent && lastCurrent !== -1 && !dragging) ensureVisible(i);
    lastCurrent = i;
  });

  function key(e: KeyboardEvent) {
    if (!count) return;
    const next = horizontal ? 'ArrowRight' : 'ArrowDown';
    const prev = horizontal ? 'ArrowLeft' : 'ArrowUp';
    if (e.key !== next && e.key !== prev) return;
    e.preventDefault();
    let i = current + (e.key === next ? 1 : -1);
    if (values.keyNavigationWraps) i = (i + count) % count;
    else i = Math.min(Math.max(i, 0), count - 1);
    setCurrent(i);
  }

  onDestroy(() => {
    stop();
    clearTimeout(wheelTimer);
  });

  const hlPos = $derived(follows ? Math.min(Math.max(current, 0), Math.max(count - 1, 0)) * stride : 0);
  const translate = $derived(horizontal ? `translateX(${-pos}px)` : `translateY(${-pos}px)`);
</script>

<div
  class="qt-listview"
  class:clip={values.clip}
  class:dragging
  style:width="{viewW}px"
  style:height="{viewH}px"
  role="listbox"
  tabindex="0"
  aria-orientation={horizontal ? 'horizontal' : 'vertical'}
  aria-activedescendant={count ? `lv-item-${current}` : undefined}
  onpointerdown={down}
  onpointermove={move}
  onpointerup={up}
  onpointercancel={up}
  onwheel={wheel}
  onkeydown={key}
>
  {#if !values.clip}<div class="viewport-frame"></div>{/if}
  <div
    class="content"
    data-part="contentItem (view)"
    style:transform={translate}
    style:width="{horizontal ? Math.max(contentLen, 1) : viewW}px"
    style:height="{horizontal ? viewH : Math.max(contentLen, 1)}px"
  >
    {#if count}
      <div
        class="q-highlight"
        data-part="highlight"
        style:width="{horizontal ? size : viewW}px"
        style:height="{horizontal ? viewH : size}px"
        style:transform={horizontal ? `translateX(${hlPos}px)` : `translateY(${hlPos}px)`}
        style:transition="transform {follows ? moveDuration : 0}ms cubic-bezier(.4,0,.2,1)"
      ></div>
    {/if}
    {#each { length: count } as _, i (i)}
      {@const start = i * stride}
      <div
        id="lv-item-{i}"
        class="qt-delegate"
        class:down={pressedIndex === i}
        class:outside={start + size <= pos || start >= pos + viewLen}
        data-index={i}
        data-part={i === 0 ? 'delegate' : undefined}
        role="option"
        aria-selected={i === current}
        style:transform={horizontal ? `translateX(${start}px)` : `translateY(${start}px)`}
        style:width="{horizontal ? size : viewW}px"
        style:height="{horizontal ? viewH : size}px"
        style:justify-content={horizontal ? 'center' : 'flex-start'}
        style:flex-direction={horizontal ? 'column' : 'row'}
      >
        <span class="dot" style:background={DOTS[i % DOTS.length]}></span>
        <span>{horizontal ? i : `Item ${i}`}</span>
      </div>
    {/each}
  </div>
</div>
