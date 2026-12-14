<script lang="ts">
  import { onMount } from 'svelte';
  import { prefs, initPrefs, QT_STYLES } from '../lib/prefs.svelte';
  import Button from '../replicas/Button.svelte';
  import Slider from '../replicas/Slider.svelte';

  let { compact = false }: { compact?: boolean } = $props();
  onMount(initPrefs);

  let primary = $state({ text: 'Primary', highlighted: true, display: 'TextBesideIcon' });
  let normal = $state({ text: 'Button', display: 'TextBesideIcon' });
  let flat = $state({ text: 'Flat', flat: true, display: 'TextBesideIcon' });
  let toggle = $state({ text: 'Checkable', checkable: true, checked: true, display: 'TextBesideIcon' });
  let slider = $state({ from: 0, to: 100, value: 62, stepSize: 0, snapMode: 'NoSnap', orientation: 'Horizontal', live: true });
</script>

<div class="showcase">
  <div class="bar">
    <div class="styles" role="radiogroup" aria-label="Style">
      {#each QT_STYLES as s}
        <button role="radio" aria-checked={prefs.style === s} class:sel={prefs.style === s} onclick={() => (prefs.style = s)}>{s}</button>
      {/each}
    </div>
    <button class="theme" onclick={() => (prefs.dark = !prefs.dark)}>{prefs.dark ? 'Dark' : 'Light'}</button>
  </div>
  <div class="qt-stage surface" data-qt-style={prefs.style} data-qt-theme={prefs.dark ? 'dark' : 'light'}>
    <div class="row">
      <Button bind:values={primary} />
      <Button bind:values={normal} />
      <Button bind:values={flat} />
      <Button bind:values={toggle} />
    </div>
    <div class="row">
      <Slider bind:values={slider} length={compact ? 220 : 300} />
      <span class="val">{Math.round(Number(slider.value))}</span>
    </div>
  </div>
</div>

<style>
  .showcase {
    border-radius: 18px; overflow: hidden; border: 1px solid var(--line-2);
    box-shadow: 0 40px 120px -30px rgba(0,0,0,.8), 0 0 80px -20px rgba(65,205,82,.25);
    background: var(--panel-solid);
  }
  .bar { display: flex; justify-content: space-between; align-items: center; padding: 10px; border-bottom: 1px solid var(--line); gap: 8px; }
  .styles { display: flex; gap: 2px; padding: 3px; border-radius: 10px; background: rgba(0,0,0,.3); border: 1px solid var(--line); }
  .styles button, .theme {
    font: 500 12.5px var(--font); color: var(--text-2); background: none; border: none; padding: 5px 11px; border-radius: 7px; cursor: pointer;
  }
  .styles button.sel { color: var(--text); background: var(--panel-2); }
  .theme { border: 1px solid var(--line); }
  .surface { background: var(--q-window); padding: 40px 28px; display: flex; flex-direction: column; gap: 26px; align-items: center; transition: background .3s; }
  .row { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; align-items: center; }
  .val { font: 600 15px var(--mono); color: var(--q-text); min-width: 32px; }
</style>
