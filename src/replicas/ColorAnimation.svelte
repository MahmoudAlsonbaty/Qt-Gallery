<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import type { Values } from '../lib/types';
  import { easingFrom, lerpColor, parseColor } from '../anim/easing';
  import { Player } from '../anim/player.svelte';
  import Transport from '../anim/Transport.svelte';
  import EasingGraph from '../anim/EasingGraph.svelte';
  import '../anim/anim.css';

  let { values = $bindable(), emit = () => {} }: { values: Values; emit?: (s: string, a?: string) => void } = $props();

  const from = $derived(String(values.from));
  const to = $derived(String(values.to));
  const fn = $derived(easingFrom(values));
  const loops = $derived(values.loops === 'Animation.Infinite' ? -1 : Number(values.loops ?? 1));
  const prop = $derived(String(values.property ?? 'color'));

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
  $effect(() => {
    const want = Boolean(values.running);
    untrack(() => {
      if (want && !player.running) player.start();
      else if (!want && player.running) player.stop();
    });
  });

  const e = $derived(fn(player.progress));
  const current = $derived(lerpColor(from, to, e));
  const rgb = $derived(current.match(/\d+(\.\d+)?/g)!.slice(0, 3).map(Number));
  const a = $derived(parseColor(from));
  const b = $derived(parseColor(to));
  const hex = (c: number[]) => '#' + c.map((x) => x.toString(16).padStart(2, '0')).join('');
</script>

<div class="an">
  <div class="an-scene">
    <div class="card" class:outline={prop !== 'color'} style:background={prop === 'color' ? current : undefined} style:border-color={prop === 'border.color' ? current : undefined}>
      <span class="title">Rectangle</span>
      <span class="val">{hex(rgb)}</span>
    </div>
    <div class="ramp" style:background="linear-gradient(90deg, {from}, {to})">
      <i style:left="calc({Math.max(0, Math.min(1, e)) * 100}% - 7px)" style:background={current}></i>
    </div>
    <span class="an-tag" style="left:8px; top:8px">rect.{prop}</span>
  </div>

  <div class="an-strip">
    <EasingGraph {fn} t={player.progress} label={String(values['easing.type'])} />
    <div class="an-side">
      <div class="an-read">
        Each channel moves on its own:<br />
        R <b>{a[0]}</b> → <b class="hl">{rgb[0]}</b> → {b[0]}<br />
        G <b>{a[1]}</b> → <b class="hl">{rgb[1]}</b> → {b[1]}<br />
        B <b>{a[2]}</b> → <b class="hl">{rgb[2]}</b> → {b[2]}
      </div>
      <Transport {player} />
    </div>
  </div>
</div>

<style>
  .card {
    position: absolute; left: 50%; top: 26px; transform: translateX(-50%);
    width: 200px; height: 82px; border-radius: 12px; border: 4px solid transparent;
    display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 4px;
    box-shadow: 0 8px 24px -10px rgba(0, 0, 0, 0.5);
    outline: 1px solid color-mix(in srgb, var(--q-text) 12%, transparent);
  }
  .title { font: 600 15px var(--q-font); color: #fff; text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3); }
  .val { font: 11px var(--mono); color: rgba(255, 255, 255, 0.85); text-shadow: 0 1px 2px rgba(0, 0, 0, 0.4); }
  .card.outline { background: var(--q-window); }
  .card.outline .title, .card.outline .val { color: var(--q-text); text-shadow: none; }
  .ramp { position: absolute; left: 24px; right: 24px; bottom: 22px; height: 10px; border-radius: 5px; }
  .ramp i {
    position: absolute; top: -4px; width: 14px; height: 14px; border-radius: 50%;
    border: 2.5px solid #fff; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.5); box-sizing: content-box; margin-top: -2px;
  }
</style>
