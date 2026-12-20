<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { Values } from '../lib/types';
  import { easing } from '../anim/easing';
  import { Player } from '../anim/player.svelte';
  import Transport from '../anim/Transport.svelte';
  import '../anim/anim.css';

  let { values = $bindable() }: { values: Values; emit?: (s: string, a?: string) => void } = $props();

  // SequentialAnimation { slide in; PauseAnimation { duration }; slide out }
  const din = $derived(Math.max(0, Number(values.slideIn)));
  const dpause = $derived(Math.max(0, Number(values.duration)));
  const dout = $derived(Math.max(0, Number(values.slideOut)));
  const total = $derived(din + dpause + dout);

  const outBack = easing('OutBack');
  const inCubic = easing('InCubic');

  // No signals here: a child of a group never emits started / finished, only top-level animations do.
  const player = new Player({ duration: () => total });
  onDestroy(() => player.dispose());

  const t = $derived(player.progress * total);
  const phase = $derived(!player.running && player.progress === 0 ? 'idle' : t < din ? 'in' : t < din + dpause ? 'pause' : t < total ? 'out' : 'done');
  // 0 = hidden above the scene, 1 = shown.
  const shown = $derived.by(() => {
    if (phase === 'idle') return 0;
    if (t < din) return din ? outBack(t / din) : 1;
    if (t < din + dpause) return 1;
    return dout ? 1 - inCubic(Math.min(1, (t - din - dpause) / dout)) : 0;
  });
  const left = $derived(total ? Math.max(0, dpause - Math.max(0, t - din)) : 0);

  const seg = $derived([
    { k: 'in', label: 'NumberAnimation (in)', d: din, at: 0, color: '#41cd52' },
    { k: 'pause', label: 'PauseAnimation', d: dpause, at: din, color: '#8b8d8f' },
    { k: 'out', label: 'NumberAnimation (out)', d: dout, at: din + dpause, color: '#ff7ab6' },
  ]);
  const pct = (ms: number) => (total ? (ms / total) * 100 : 0);
</script>

<div class="an">
  <div class="an-scene">
    <div class="banner" style="transform: translate(-50%, {(shown - 1) * 80 + 14}px)">
      <span class="ico">✓</span>
      <div>
        <b>Changes saved</b>
        <small>{phase === 'pause' ? `holding… ${(left / 1000).toFixed(1)} s left` : 'sync complete'}</small>
      </div>
    </div>
    <span class="an-tag" style="left:8px; bottom:8px">
      {#if phase === 'pause'}
        <b style="color:#f5b544">PauseAnimation running</b>: nothing changes, the sequence just waits
      {:else if phase === 'in' || phase === 'out'}
        banner.y is animating
      {:else}
        press Start
      {/if}
    </span>
  </div>

  <div class="timeline">
    {#each seg as s}
      {#if s.d > 0}
        <div class="bar" class:now={phase === s.k} style="left:{pct(s.at)}%; width:{pct(s.d)}%; --c:{s.color}" class:hatch={s.k === 'pause'}>
          <span>{s.label} · {s.d} ms</span>
        </div>
      {/if}
    {/each}
    <div class="head" style="left:{player.progress * 100}%"></div>
  </div>

  <div class="an-strip">
    <div class="an-side">
      <div class="an-read">
        total = {din} + <b class="hl">{dpause}</b> + {dout} = <b>{total}</b> ms ·
        the pause is <b>{total ? Math.round((dpause / total) * 100) : 0}%</b> of it
      </div>
      <Transport {player} />
    </div>
  </div>
</div>

<style>
  .banner {
    position: absolute; left: 50%; top: 0; display: flex; align-items: center; gap: 10px;
    padding: 10px 16px 10px 12px; border-radius: 12px; min-width: 210px;
    background: #2a2f3a; color: #fff; box-shadow: 0 10px 26px -10px rgba(0, 0, 0, 0.6);
  }
  .banner b { display: block; font: 600 13px var(--q-font); }
  .banner small { font: 11px var(--mono); opacity: 0.7; }
  .ico { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: #41cd52; color: #07130a; font-weight: 700; }
  .timeline { position: relative; height: 34px; border-radius: 8px; background: color-mix(in srgb, var(--q-text) 4%, transparent); }
  .bar {
    position: absolute; top: 5px; bottom: 5px; border-radius: 5px; overflow: hidden;
    background: color-mix(in srgb, var(--c) 30%, transparent); border: 1px solid var(--c);
    display: flex; align-items: center; padding: 0 6px; box-sizing: border-box;
  }
  .bar.hatch {
    background: repeating-linear-gradient(45deg, color-mix(in srgb, var(--c) 25%, transparent) 0 6px, transparent 6px 12px);
  }
  .bar.now { box-shadow: 0 0 0 2px var(--c); }
  .bar span { font: 600 10px var(--mono); color: var(--q-text); white-space: nowrap; }
  .head { position: absolute; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: #f5b544; }
</style>
