<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import type { Values } from '../lib/types';
  import { easingFrom, lerp } from '../anim/easing';
  import { Player } from '../anim/player.svelte';
  import Transport from '../anim/Transport.svelte';
  import EasingGraph from '../anim/EasingGraph.svelte';
  import '../anim/anim.css';

  let { values = $bindable(), emit = () => {} }: { values: Values; emit?: (s: string, a?: string) => void } = $props();

  const prop = $derived(String(values.property ?? 'x'));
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

  // The animated property's current value. Before the first run the box sits at its own value.
  const resting: Record<string, number> = { x: 0, rotation: 0, scale: 1, opacity: 1 };
  let started = $state(false);
  const current = $derived(started ? lerp(from, to, fn(player.progress)) : resting[prop]);
  $effect(() => {
    if (player.running) started = true;
  });

  // Switching the property picks sensible from / to values for it.
  const ranges: Record<string, [number, number]> = { x: [0, 300], rotation: [0, 360], scale: [0.4, 1.6], opacity: [1, 0] };
  let lastProp = untrack(() => prop);
  $effect(() => {
    const p = prop;
    if (p === lastProp) return;
    lastProp = p;
    untrack(() => {
      player.stop();
      started = false;
      [values.from, values.to] = ranges[p] ?? [0, 100];
    });
  });

  // `running` in the props panel drives the player, and the player writes it back.
  $effect(() => {
    const want = Boolean(values.running);
    untrack(() => {
      if (want && !player.running) player.start();
      else if (!want && player.running) player.stop();
    });
  });

  // Positions are fractions of the scene width, so the scene can shrink on small screens.
  const xPct = (v: number) => 0.03 + (v / 300) * 0.94;
  const at = (f: number) => `left:calc((100% - 56px) * ${f}); top:57px`;
  const style = $derived.by(() => {
    const v = current;
    switch (prop) {
      case 'x':
        return at(xPct(v));
      case 'rotation':
        return `${at(0.5)}; transform:rotate(${v}deg)`;
      case 'scale':
        return `${at(0.5)}; transform:scale(${v})`;
      default:
        return `${at(0.5)}; opacity:${Math.max(0, Math.min(1, v))}`;
    }
  });
  const fmt = (n: number) => (Math.abs(n) >= 10 ? n.toFixed(1) : n.toFixed(3));
</script>

<div class="an">
  <div class="an-scene">
    {#if prop === 'x'}
      <div class="an-ghost" style={at(xPct(from))}>from</div>
      <div class="an-ghost" style={at(xPct(to))}>to</div>
    {/if}
    <div class="an-box" {style}>box</div>
    <span class="an-tag" style="left:8px; top:8px">box.{prop} = <b style="color:#41cd52">{fmt(current)}</b></span>
  </div>

  <div class="an-strip">
    <EasingGraph {fn} t={player.progress} label={String(values['easing.type'])} />
    <div class="an-side">
      <div class="an-read">
        time <b>{Math.round(player.progress * player.duration)}</b> ms → progress <b>{player.progress.toFixed(2)}</b><br />
        easing.type gives <b class="hl">{fn(player.progress).toFixed(3)}</b><br />
        {prop} = from + ({to} − {from}) × <b class="hl">{fn(player.progress).toFixed(2)}</b>
      </div>
      <Transport {player} />
    </div>
  </div>
</div>
