<script lang="ts">
  // The SequentialAnimation / ParallelAnimation replica: a box driven by up to three child
  // animations (and a pause), drawn as a timeline so you can see when each child runs.
  import { onDestroy, untrack } from 'svelte';
  import type { Values } from '../lib/types';
  import { easing, lerp } from './easing';
  import { Player } from './player.svelte';
  import Transport from './Transport.svelte';
  import './anim.css';

  let {
    values = $bindable(),
    emit = () => {},
    mode,
  }: { values: Values; emit?: (s: string, a?: string) => void; mode: 'sequential' | 'parallel' } = $props();

  interface Step {
    key: string;
    label: string;
    qml: string;
    duration: number;
    color: string;
    prop?: 'x' | 'rotation' | 'opacity';
    from?: number;
    to?: number;
  }

  const fn = $derived(easing(String(values.curve ?? 'InOutQuad')));
  const steps = $derived.by<Step[]>(() => {
    const all: Step[] = [
      { key: 'move', label: 'x: 0 → 300', qml: 'NumberAnimation', duration: Number(values.move), color: '#41cd52', prop: 'x', from: 0, to: 300 },
      { key: 'pause', label: 'pause', qml: 'PauseAnimation', duration: mode === 'sequential' ? Number(values.pause) : 0, color: '#8b8d8f' },
      { key: 'spin', label: 'rotation: 0 → 180', qml: 'RotationAnimation', duration: Number(values.spin), color: '#5aa8ff', prop: 'rotation', from: 0, to: 180 },
      { key: 'fade', label: 'opacity: 1 → 0.3', qml: 'NumberAnimation', duration: Number(values.fade), color: '#ff7ab6', prop: 'opacity', from: 1, to: 0.3 },
    ];
    return all.filter((s) => s.duration > 0);
  });
  // When each child starts, in ms from the start of the group.
  const starts = $derived.by(() => {
    let t = 0;
    return steps.map((s) => {
      const at = mode === 'sequential' ? t : 0;
      t += s.duration;
      return at;
    });
  });
  const total = $derived(mode === 'sequential' ? steps.reduce((n, s) => n + s.duration, 0) : Math.max(0, ...steps.map((s) => s.duration)));
  const loops = $derived(values.loops === 'Animation.Infinite' ? -1 : Number(values.loops ?? 1));

  let lastActive = -1;
  const player = new Player({
    duration: () => total,
    loops: () => loops,
    alwaysRunToEnd: () => Boolean(values.alwaysRunToEnd),
    emit: (s, a) => {
      if (s === 'started') values.running = true;
      if (s === 'stopped') values.running = false;
      emit(s, a);
    },
    onFrame: (p) => {
      // Tell the console when a sequential group moves on to its next child.
      if (mode !== 'sequential') return;
      const t = p * total;
      const i = starts.findLastIndex((st) => t >= st);
      if (i !== lastActive && player.running && !player.paused && i >= 0 && p < 1) {
        lastActive = i;
        emit('stepStarted', `${steps[i].qml} (${steps[i].label})`);
      }
      if (p >= 1) lastActive = -1;
    },
  });
  onDestroy(() => player.dispose());
  $effect(() => {
    const want = Boolean(values.running);
    untrack(() => {
      if (want && !player.running) {
        lastActive = -1;
        player.start();
      } else if (!want && player.running) player.stop();
    });
  });

  const t = $derived(player.progress * total);
  const local = (i: number) => (steps[i].duration ? Math.min(1, Math.max(0, (t - starts[i]) / steps[i].duration)) : 1);
  const val = $derived.by(() => {
    const v: Record<string, number> = { x: 0, rotation: 0, opacity: 1 };
    steps.forEach((s, i) => {
      // Before its turn in a later loop, a child's property still holds where it ended last loop.
      const l = mode === 'sequential' && t < starts[i] && player.loop > 0 ? 1 : local(i);
      if (s.prop) v[s.prop] = lerp(s.from!, s.to!, fn(l));
    });
    return v;
  });
  const activeIdx = $derived(steps.map((_, i) => player.running && t >= starts[i] && t < starts[i] + steps[i].duration));
</script>

<div class="an">
  <div class="an-scene">
    <div
      class="an-box"
      style="top:57px; left:calc((100% - 56px) * {0.03 + (val.x / 300) * 0.94}); transform:rotate({val.rotation}deg); opacity:{val.opacity}"
    >box</div>
    <span class="an-tag" style="left:8px; top:8px">x {val.x.toFixed(0)} · rotation {val.rotation.toFixed(0)}° · opacity {val.opacity.toFixed(2)}</span>
  </div>

  <div class="tl">
    <div class="rows">
      {#each steps as s, i (s.key)}
        <div class="row">
          <span class="name" class:on={activeIdx[i]}><code>{s.qml}</code><small>{s.label}</small></span>
          <div class="lane">
            <div
              class="bar"
              class:on={activeIdx[i]}
              class:pause={s.key === 'pause'}
              style:left="{total ? (starts[i] / total) * 100 : 0}%"
              style:width="{total ? (s.duration / total) * 100 : 0}%"
              style:--c={s.color}
            >
              <i style:width="{local(i) * 100}%"></i>
              <span>{s.duration} ms</span>
            </div>
          </div>
        </div>
      {/each}
      <div class="playhead" style:left="calc(150px + (100% - 150px) * {player.progress})"></div>
    </div>
    <div class="sum">
      {mode === 'sequential' ? 'one after another: ' + steps.map((s) => s.duration).join(' + ') : 'all at once: the longest child,'}
      = <b>{total} ms</b> per loop
    </div>
  </div>

  <Transport {player} />
</div>

<style>
  .tl { display: flex; flex-direction: column; gap: 6px; }
  .rows { position: relative; display: flex; flex-direction: column; gap: 5px; }
  .row { display: grid; grid-template-columns: 150px 1fr; align-items: center; }
  .name { display: flex; flex-direction: column; line-height: 1.2; opacity: 0.75; }
  .name.on { opacity: 1; }
  .name code { font: 600 11px var(--mono); color: var(--q-text); }
  .name small { font: 10px var(--mono); color: var(--q-text-dim); }
  .lane { position: relative; height: 24px; border-radius: 6px; background: color-mix(in srgb, var(--q-text) 5%, transparent); }
  .bar {
    position: absolute; top: 2px; bottom: 2px; border-radius: 5px; overflow: hidden;
    background: color-mix(in srgb, var(--c) 25%, transparent); border: 1px solid color-mix(in srgb, var(--c) 60%, transparent);
    transition: box-shadow 0.2s;
  }
  .bar.on { box-shadow: 0 0 0 2px var(--c); }
  .bar.pause { background: repeating-linear-gradient(45deg, color-mix(in srgb, var(--c) 18%, transparent) 0 5px, transparent 5px 10px); }
  .bar i { position: absolute; left: 0; top: 0; bottom: 0; background: color-mix(in srgb, var(--c) 55%, transparent); }
  .bar span { position: relative; padding-left: 6px; font: 600 10px/20px var(--mono); color: var(--q-text); white-space: nowrap; }
  .playhead { position: absolute; top: -4px; bottom: -4px; width: 2px; margin-left: -1px; background: #f5b544; border-radius: 1px; pointer-events: none; }
  .sum { font: 11.5px var(--mono); color: var(--q-text-dim); text-align: right; }
  .sum b { color: var(--q-text); }
</style>
