<script lang="ts">
  import { onMount } from 'svelte';
  import { prefs, initPrefs, toggleLearned } from '../lib/prefs.svelte';
  let { slug }: { slug: string } = $props();
  onMount(initPrefs);
  const learned = $derived(prefs.learned.includes(slug));
</script>

<button class:on={learned} onclick={() => toggleLearned(slug)} aria-pressed={learned}>
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12l5 5L20 7" /></svg>
  {learned ? 'Learned' : 'Mark as learned'}
</button>

<style>
  button {
    display: inline-flex; align-items: center; gap: 7px; height: 34px; padding: 0 14px;
    font: 500 13px var(--font); color: var(--text-2); cursor: pointer;
    background: rgba(255,255,255,.04); border: 1px solid var(--line-2); border-radius: 999px;
    transition: all 0.2s var(--ease);
  }
  button:hover { color: var(--text); }
  button.on { color: #07130a; background: var(--accent); border-color: var(--accent); }
</style>
