<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { Values } from '../lib/types';
  import { easingFrom, lerp } from '../anim/easing';
  import EasingGraph from '../anim/EasingGraph.svelte';
  import '../anim/anim.css';

  let { values = $bindable() }: { values: Values; emit?: (s: string, a?: string) => void } = $props();

  // A picture-in-picture player docked by AnchorChanges in four states. The Transition's
  // AnchorAnimation moves it from wherever it is now to where the new anchors put it.
  type Corner = 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';
  const CORNERS: Corner[] = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'];
  const W = 124, H = 70, M = 12, SH = 230;

  const fn = $derived(easingFrom(values));
  let w = $state(500);
  let cur = $state<Corner>('bottomRight');
  let slow = $state(1);

  const spot = (c: Corner, width: number) => ({
    x: c.endsWith('Left') ? M : width - W - M,
    y: c.startsWith('top') ? M : SH - H - M,
  });

  let pos = $state({ x: 364, y: SH - H - M });
  let p = $state(1); // progress of the current transition, before easing
  let from = { x: 364, y: SH - H - M };
  let raf = 0, t0 = 0;
  const caf = (id: number) => {
    if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(id);
  };
  onDestroy(() => caf(raf));

  // Keep the docked position right when the scene is resized.
  $effect(() => {
    const s = spot(cur, w);
    if (p >= 1) pos = s;
  });

  function go(c: Corner) {
    if (c === cur && p >= 1) return;
    cur = c;
    from = { ...pos }; // a new transition starts from the current position
    const d = Number(values.duration);
    caf(raf);
    if (d <= 0) {
      p = 1;
      pos = spot(c, w);
      return;
    }
    p = 0;
    t0 = performance.now();
    const tick = (now: number) => {
      p = Math.min(1, ((now - t0) * slow) / d);
      const to = spot(cur, w);
      const e = fn(p);
      pos = { x: lerp(from.x, to.x, e), y: lerp(from.y, to.y, e) };
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  function click(e: MouseEvent) {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const left = e.clientX - r.left < r.width / 2;
    const top = e.clientY - r.top < r.height / 2;
    go(`${top ? 'top' : 'bottom'}${left ? 'Left' : 'Right'}` as Corner);
  }

  const anchors = $derived(
    `anchors.${cur.startsWith('top') ? 'top' : 'bottom'}: parent.${cur.startsWith('top') ? 'top' : 'bottom'}; anchors.${cur.endsWith('Left') ? 'left' : 'right'}: parent.${cur.endsWith('Left') ? 'left' : 'right'}`,
  );
</script>

<div class="an">
  <div class="an-scene tall area" bind:clientWidth={w} onclick={click} role="presentation">
    <div class="feed">
      {#each Array(4) as _, i}<div class="post" style="width:{[78, 64, 84, 52][i]}%"></div>{/each}
    </div>
    {#each CORNERS as c}
      {@const s = spot(c, w)}
      <div class="dock" class:sel={c === cur} style="left:{s.x}px; top:{s.y}px">{c}</div>
    {/each}
    <div class="pip" style="left:{pos.x}px; top:{pos.y}px">
      <div class="play">▶</div>
      <div class="bar"><div style="width:42%"></div></div>
    </div>
    <span class="an-tag" style="left:50%; top:50%; transform:translate(-50%,-50%)">click a quarter to dock the player there</span>
  </div>

  <div class="an-strip">
    <EasingGraph {fn} t={p} label={String(values['easing.type'])} />
    <div class="an-side">
      <div class="an-read">
        state: <b>"{cur}"</b><br />
        AnchorChanges {'{'} <b class="hl">{anchors}</b> {'}'}<br />
        progress <b>{p.toFixed(2)}</b> → eased <b class="hl">{fn(p).toFixed(2)}</b>
      </div>
      <div class="row">
        {#each CORNERS as c}
          <button class="an-btn" class:sel={c === cur} onclick={() => go(c)}>{c}</button>
        {/each}
      </div>
      <div class="row">
        <span class="an-hint">slow-mo</span>
        {#each [0.25, 1] as s}
          <button class="an-btn" class:sel={slow === s} onclick={() => (slow = s)}>{s}×</button>
        {/each}
      </div>
    </div>
  </div>
</div>

<style>
  .area { cursor: pointer; }
  .feed { position: absolute; inset: 14px 30%; display: flex; flex-direction: column; gap: 10px; pointer-events: none; opacity: 0.6; }
  .post { height: 34px; border-radius: 8px; background: color-mix(in srgb, var(--q-text) 7%, transparent); }
  .dock {
    position: absolute; width: 124px; height: 70px; border-radius: 10px; box-sizing: border-box; pointer-events: none;
    border: 1.5px dashed color-mix(in srgb, var(--q-text) 22%, transparent);
    display: grid; place-items: end center; padding-bottom: 3px; font: 600 9.5px var(--mono); color: var(--q-text-dim);
  }
  .dock.sel { border-color: #41cd52; color: #41cd52; }
  .pip {
    position: absolute; width: 124px; height: 70px; border-radius: 10px; overflow: hidden; pointer-events: none;
    background: linear-gradient(135deg, #253047, #101522); box-shadow: 0 10px 24px -8px rgba(0, 0, 0, 0.7);
  }
  .play { position: absolute; inset: 0; display: grid; place-items: center; color: #fff; font-size: 18px; opacity: 0.9; }
  .bar { position: absolute; left: 8px; right: 8px; bottom: 7px; height: 3px; border-radius: 2px; background: rgba(255, 255, 255, 0.25); }
  .bar div { height: 100%; border-radius: 2px; background: #41cd52; }
  .row { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
</style>
