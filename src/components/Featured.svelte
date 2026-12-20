<script lang="ts">
  import { onMount } from 'svelte';
  import { prefs, initPrefs } from '../lib/prefs.svelte';
  import { replicas } from '../replicas';
  import LabPreview from '../layoutlab/LabPreview.svelte';
  import type { Spec } from '../layoutlab/tree';
  import type { Values } from '../lib/types';

  interface Card {
    name: string;
    replica: string;
    href: string;
    summary: string;
    module: string;
    values: Values;
    lab?: Spec;
  }
  let { cards }: { cards: Card[] } = $props();
  onMount(initPrefs);

  // Each card gets its own copy of the preview state.
  const state = $state(cards.map((c) => ({ ...c.values })));
</script>

<div class="grid">
  {#each cards as card, i (card.name)}
    {@const Replica = replicas[card.replica]}
    <article class="card">
      <div class="preview qt-stage" data-qt-style={prefs.style} data-qt-theme={prefs.dark ? 'dark' : 'light'}>
        {#if card.lab}<LabPreview spec={card.lab} />{:else if Replica}<Replica bind:values={state[i]} />{/if}
      </div>
      <a class="body" href={card.href}>
        <div class="top">
          <h3>{card.name}</h3>
          <code>{card.module}</code>
        </div>
        <p>{card.summary}</p>
        <span class="go">Open playground →</span>
      </a>
    </article>
  {/each}
</div>

<style>
  .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
  .card {
    display: flex; flex-direction: column; border-radius: 18px; overflow: hidden;
    border: 1px solid var(--line); background: var(--panel);
    transition: border-color 0.25s, transform 0.25s var(--ease);
  }
  .card:hover { border-color: rgba(65, 205, 82, 0.35); transform: translateY(-3px); }
  .preview {
    display: grid; place-items: center; height: 190px; overflow: hidden;
    background: var(--q-window); transition: background 0.3s;
    border-bottom: 1px solid var(--line);
  }
  .body { display: flex; flex-direction: column; gap: 6px; padding: 18px 20px 20px; flex: 1; }
  .top { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
  h3 { margin: 0; font-size: 17px; letter-spacing: -0.01em; }
  code { font-size: 11px; color: var(--text-3); }
  p { margin: 0; font-size: 13.5px; color: var(--text-2); flex: 1; }
  .go { margin-top: 8px; font-size: 13px; font-weight: 600; color: var(--accent-2); }
  @media (max-width: 1200px) { .grid { grid-template-columns: 1fr; } }
</style>
