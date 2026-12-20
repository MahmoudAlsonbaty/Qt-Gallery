<script lang="ts">
  import { untrack } from 'svelte';
  import type { Values } from '../lib/types';
  import { easing } from '../anim/easing';
  import { run } from '../anim/tween.svelte';
  import CardView from '../anim/CardView.svelte';
  import { BASE, STATES, resolve, mix, type CardProps } from '../anim/stateCard';
  import '../anim/anim.css';

  let { values = $bindable(), emit = () => {} }: { values: Values; emit?: (s: string, a?: string) => void } = $props();

  const state = $derived(String(values.state ?? 'base'));
  let shown: CardProps = $state(resolve(untrack(() => String(values.state ?? 'base'))));
  let ctrl: AbortController | undefined;
  let prev = untrack(() => state);

  $effect(() => {
    const to = state;
    if (to === prev) return;
    const from = prev;
    prev = to;
    untrack(() => {
      emit('stateChanged', `state: "${to === 'base' ? '' : to}"  (was "${from === 'base' ? '' : from}")`);
      ctrl?.abort();
      const target = resolve(to);
      if (!values.animate) {
        shown = target; // no Transition: the PropertyChanges apply in one frame
        return;
      }
      const c = (ctrl = new AbortController());
      const start = { ...shown };
      const fn = easing(String(values.curve ?? 'InOutQuad'));
      run({ duration: Number(values.duration), easing: fn }, (e) => (shown = mix(start, target, e)), c.signal);
    });
  });

  const names = Object.keys(STATES);
  const set = (s: string) => (values.state = s);
  const changes = $derived(STATES[state] ?? {});
  const fmt = (v: unknown) => (typeof v === 'string' ? `"${v}"` : String(v));
</script>

<div class="an">
  <div class="an-scene tall stage">
    <CardView p={shown} onclick={() => set(state === 'expanded' ? 'base' : 'expanded')} />
    <span class="an-tag" style="left:8px; top:8px">card.state: "{state === 'base' ? '' : state}"</span>
  </div>

  <div class="chips" role="radiogroup" aria-label="state">
    {#each names as n}
      <button class="an-btn" class:sel={state === n} role="radio" aria-checked={state === n} onclick={() => set(n)}>
        {n === 'base' ? '"" (base)' : `"${n}"`}
      </button>
    {/each}
  </div>

  <table class="pc">
    <thead><tr><th>property</th><th>base value</th><th>in this state</th></tr></thead>
    <tbody>
      {#each Object.keys(BASE) as k}
        {@const changed = k in changes}
        <tr class:changed>
          <td><code>{k}</code></td>
          <td>{fmt(BASE[k as keyof CardProps])}</td>
          <td>{changed ? fmt(changes[k as keyof CardProps]) : '—'}</td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .stage { display: grid; place-items: center; }
  .chips { display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; }
  .chips .an-btn { font-family: var(--mono); font-size: 11.5px; }
  .pc { width: 100%; border-collapse: collapse; font: 11.5px var(--mono); color: var(--q-text-dim); }
  .pc th { text-align: left; font: 600 10px var(--font); text-transform: uppercase; letter-spacing: 0.06em; padding: 4px 8px; }
  .pc td { padding: 3px 8px; border-top: 1px solid color-mix(in srgb, var(--q-text) 8%, transparent); }
  .pc code { color: var(--q-text); }
  .pc tr.changed td { color: #41cd52; }
  .pc tr.changed td:first-child code { color: #41cd52; }
</style>
