<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import type { Values } from '../lib/types';
  import { easingFrom, lerp } from '../anim/easing';
  import { Player } from '../anim/player.svelte';
  import Transport from '../anim/Transport.svelte';
  import EasingGraph from '../anim/EasingGraph.svelte';
  import '../anim/anim.css';

  let { values = $bindable(), emit = () => {} }: { values: Values; emit?: (s: string, a?: string) => void } = $props();

  // One PropertyAnimation, several targets × several properties: every pair gets the same from, to and curve.
  const ALL = ['box1', 'box2', 'box3'];
  const targets = $derived(
    String(values.targets ?? '[box1]')
      .replace(/[[\]\s]/g, '')
      .split(',')
      .filter(Boolean),
  );
  const props = $derived(
    String(values.properties ?? 'width')
      .replace(/"/g, '')
      .split(',')
      .map((s) => s.trim()),
  );
  const from = $derived(Number(values.from));
  const to = $derived(Number(values.to));
  const fn = $derived(easingFrom(values));
  const loops = $derived(values.loops === 'Animation.Infinite' ? -1 : Number(values.loops ?? 1));

  const player = new Player({
    duration: () => Number(values.duration),
    loops: () => loops,
    alwaysRunToEnd: () => Boolean(values.alwaysRunToEnd),
    emit: (s, a) => {
      if (s === 'started') values.running = true;
      if (s === 'stopped') values.running = false;
      emit(s, a);
    },
  });
  onDestroy(() => player.dispose());

  // Each box keeps its own values; the animation writes only the pairs it targets.
  const REST = { width: 48, height: 48, radius: 8 };
  let boxes = $state(ALL.map(() => ({ ...REST })));
  let started = $state(false);
  $effect(() => {
    if (player.running) started = true;
  });
  $effect(() => {
    const v = lerp(from, to, fn(player.progress));
    if (!started) return;
    untrack(() => {
      for (const id of targets) {
        const b = boxes[ALL.indexOf(id)];
        if (!b) continue;
        for (const p of props) if (p in b) (b as Record<string, number>)[p] = v;
      }
    });
  });

  // Changing what is targeted puts every box back to rest, so the comparison stays clear.
  const key = $derived(`${targets.join()}|${props.join()}`);
  let lastKey = untrack(() => key);
  $effect(() => {
    const k = key;
    if (k === lastKey) return;
    lastKey = k;
    untrack(() => {
      player.stop();
      started = false;
      boxes = ALL.map(() => ({ ...REST }));
    });
  });

  $effect(() => {
    const want = Boolean(values.running);
    untrack(() => {
      if (want && !player.running) player.start();
      else if (!want && player.running) player.stop();
    });
  });

  const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
  const fmt = (n: number) => n.toFixed(0);
  const v = $derived(lerp(from, to, fn(player.progress)));
</script>

<div class="an">
  <div class="an-scene tall row">
    {#each ALL as id, i}
      {@const b = boxes[i]}
      {@const on = targets.includes(id)}
      <div class="slot">
        <div
          class="an-box card"
          class:off={!on}
          style="width:{clamp(b.width, 0, 150)}px; height:{clamp(b.height, 0, 160)}px; border-radius:{clamp(b.radius, 0, 80)}px"
        ></div>
        <span class="name" class:on>{id}{on ? '' : ' (not a target)'}</span>
      </div>
    {/each}
  </div>

  <div class="an-strip">
    <EasingGraph {fn} t={player.progress} label={String(values['easing.type'])} />
    <div class="an-side">
      <div class="an-read">
        {targets.length} target{targets.length === 1 ? '' : 's'} × {props.length} propert{props.length === 1 ? 'y' : 'ies'} =
        <b>{targets.length * props.length}</b> values, all set to<br />
        from + ({to} − {from}) × <b class="hl">{fn(player.progress).toFixed(2)}</b> = <b class="hl">{fmt(v)}</b><br />
        {#each targets as t}<span class="pair">{t}.{props.join(`, ${t}.`)}</span>{/each}
      </div>
      <Transport {player} />
    </div>
  </div>
</div>

<style>
  .row { display: grid; grid-template-columns: repeat(3, 1fr); align-items: end; padding: 0 10px 12px; }
  .slot { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 8px; height: 100%; }
  .card { position: relative; }
  .card.off { filter: grayscale(1); opacity: 0.35; box-shadow: none; }
  .name { font: 600 10.5px var(--mono); color: var(--q-text-dim); }
  .name.on { color: #41cd52; }
  .pair { display: inline-block; margin-right: 8px; color: var(--q-text); }
</style>
