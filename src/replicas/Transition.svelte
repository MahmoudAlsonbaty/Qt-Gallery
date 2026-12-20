<script lang="ts">
  import { untrack } from 'svelte';
  import type { Values } from '../lib/types';
  import { easing } from '../anim/easing';
  import { run } from '../anim/tween.svelte';
  import CardView from '../anim/CardView.svelte';
  import { STATES, resolve, mix, type CardProps } from '../anim/stateCard';
  import '../anim/anim.css';

  let { values = $bindable(), emit = () => {} }: { values: Values; emit?: (s: string, a?: string) => void } = $props();

  const names = Object.keys(STATES).filter((n) => n !== 'disabled');
  const qname = (s: string) => (s === 'base' ? '' : s);
  const unq = (v: unknown) => String(v ?? '"*"').replace(/"/g, '');
  const from = $derived(unq(values.from));
  const to = $derived(unq(values.to));

  let state = $state('base');
  let shown: CardProps = $state(resolve('base'));
  let verdict = $state<{ kind: 'forward' | 'reversed' | 'none'; text: string } | null>(null);
  let running = $state(false);
  let progress = $state(0);
  let ctrl: AbortController | undefined;

  // Qt's rule: "*" matches any state, "" is the base state.
  const matches = (pattern: string, s: string) => pattern === '*' || pattern === qname(s);

  const GROUPS: (keyof CardProps)[][] = [
    ['card.height'],
    ['details.opacity', 'avatar.scale', 'card.opacity', 'badge.opacity'],
    ['card.color'],
  ];
  const GROUP_LABEL = ['height', 'opacity, scale', 'color'];

  function go(next: string) {
    if (next === state) return;
    const old = state;
    state = next;
    emit('stateChanged', `state: "${qname(next)}"`);
    ctrl?.abort();
    const target = resolve(next);
    let reversed = false;
    if (matches(from, old) && matches(to, next)) {
      verdict = { kind: 'forward', text: `"${qname(old)}" → "${qname(next)}" matches from: "${from}", to: "${to}"` };
    } else if (values.reversible && matches(from, next) && matches(to, old)) {
      reversed = true;
      verdict = { kind: 'reversed', text: `no direct match, but reversible: runs backwards` };
    } else {
      verdict = { kind: 'none', text: `"${qname(old)}" → "${qname(next)}" matches no Transition: it jumps` };
      if (running) emit('runningChanged', 'running: false');
      running = false;
      shown = target;
      return;
    }

    const c = (ctrl = new AbortController());
    const start = { ...shown };
    const d = Number(values.duration);
    const seq = values.order === 'sequential';
    const groups = reversed ? [...GROUPS].reverse() : GROUPS;
    const fn = easing(String(values.curve ?? 'InOutQuad'));
    const total = seq ? d * groups.length : d;
    running = true;
    emit('runningChanged', 'running: true');
    run({ duration: total }, (_e, t) => {
      progress = t;
      let p = { ...start };
      groups.forEach((keys, i) => {
        const local = seq ? Math.min(1, Math.max(0, t * groups.length - i)) : t;
        // Played backwards, the easing curve runs backwards too.
        const e = reversed ? 1 - fn(1 - local) : fn(local);
        p = { ...p, ...pick(mix(start, target, e, keys), keys) };
      });
      shown = p;
    }, c.signal).then(() => {
      if (ctrl !== c) return;
      running = false;
      emit('runningChanged', 'running: false');
    });
  }
  const pick = (o: CardProps, keys: (keyof CardProps)[]) => Object.fromEntries(keys.map((k) => [k, o[k]]));

  // Reset the verdict when the transition is edited.
  $effect(() => {
    void from, void to, void values.reversible, void values.order;
    untrack(() => (verdict = null));
  });
  const seqOrder = $derived(values.order === 'sequential');
</script>

<div class="an">
  <div class="an-scene tall stage">
    <CardView p={shown} onclick={() => go(state === 'expanded' ? 'base' : 'expanded')} />
    <span class="an-tag" style="left:8px; top:8px">state: "{qname(state)}"</span>
  </div>

  <div class="chips">
    <span>go to</span>
    {#each names as n}
      <button class="an-btn" class:sel={state === n} onclick={() => go(n)}>"{qname(n)}"</button>
    {/each}
  </div>

  <div class="verdict" data-kind={verdict?.kind ?? 'idle'}>
    {#if verdict}
      <b>{verdict.kind === 'forward' ? '✓ matched' : verdict.kind === 'reversed' ? '↩ reversed' : '✗ no match'}</b>
      <span>{verdict.text}</span>
    {:else}
      <span>This Transition runs from <code>"{from}"</code> to <code>"{to}"</code>{values.reversible ? ', and back' : ''}. Switch states to test it.</span>
    {/if}
  </div>

  {#if seqOrder}
    <div class="steps">
      {#each GROUP_LABEL as g, i}
        <span class:on={running && progress * 3 >= i && progress * 3 < i + 1}>{i + 1}. {g}</span>
      {/each}
    </div>
  {/if}
</div>

<style>
  .stage { display: grid; place-items: center; }
  .chips { display: flex; gap: 6px; align-items: center; justify-content: center; flex-wrap: wrap; font-size: 12px; color: var(--q-text-dim); }
  .chips .an-btn { font-family: var(--mono); font-size: 11.5px; }
  .verdict {
    display: flex; gap: 10px; align-items: baseline; padding: 9px 12px; border-radius: 8px; font: 12px var(--mono);
    color: var(--q-text-dim); border: 1px solid color-mix(in srgb, var(--q-text) 12%, transparent); min-height: 38px;
  }
  .verdict b { white-space: nowrap; }
  .verdict[data-kind='forward'] { border-color: #41cd52; } .verdict[data-kind='forward'] b { color: #41cd52; }
  .verdict[data-kind='reversed'] { border-color: #5aa8ff; } .verdict[data-kind='reversed'] b { color: #5aa8ff; }
  .verdict[data-kind='none'] { border-color: #f5b544; } .verdict[data-kind='none'] b { color: #f5b544; }
  .verdict code { color: var(--q-text); }
  .steps { display: flex; gap: 6px; justify-content: center; font: 11px var(--mono); color: var(--q-text-dim); }
  .steps span { padding: 3px 8px; border-radius: 999px; border: 1px solid color-mix(in srgb, var(--q-text) 12%, transparent); }
  .steps span.on { color: #41cd52; border-color: #41cd52; }
</style>
