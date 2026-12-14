<script lang="ts">
  import { onMount } from 'svelte';
  import { prefs, initPrefs, QT_STYLES } from '../lib/prefs.svelte';
  import Button from '../replicas/Button.svelte';
  import Slider from '../replicas/Slider.svelte';
  import ListView from '../replicas/ListView.svelte';

  onMount(initPrefs);

  // One shared state, so changing a control in one style changes it in all four.
  const s = $state({
    normal: { text: 'Button', display: 'TextBesideIcon' },
    primary: { text: 'Highlighted', highlighted: true, display: 'TextBesideIcon' },
    flat: { text: 'Flat', flat: true, display: 'TextBesideIcon' },
    check: { text: 'Checkable', checkable: true, checked: true, display: 'TextBesideIcon' },
    disabled: { text: 'Disabled', enabled: false, display: 'TextBesideIcon' },
    slider: { from: 0, to: 100, value: 45, stepSize: 0, snapMode: 'NoSnap', orientation: 'Horizontal', live: true },
    list: { model: 12, currentIndex: 1, orientation: 'Vertical', spacing: 0, delegateSize: 40, clip: true, highlightFollowsCurrentItem: true, highlightMoveDuration: 200, snapMode: 'NoSnap', boundsBehavior: 'DragAndOvershootBounds', interactive: true },
  });
</script>

<div class="toolbar">
  <span>Every column shares the same state. Change a control in one style and all four update.</span>
  <button class="theme" onclick={() => (prefs.dark = !prefs.dark)}>{prefs.dark ? '☾ Dark' : '☀ Light'}</button>
</div>

<div class="cols">
  {#each QT_STYLES as style}
    <section class="col">
      <header><b>{style}</b><code>QQuickStyle::setStyle("{style}")</code></header>
      <div class="qt-stage surface" data-qt-style={style} data-qt-theme={prefs.dark ? 'dark' : 'light'}>
        <div class="stack">
          <Button bind:values={s.normal} />
          <Button bind:values={s.primary} />
          <Button bind:values={s.flat} />
          <Button bind:values={s.check} />
          <Button bind:values={s.disabled} />
        </div>
        <Slider bind:values={s.slider} length={220} />
        <div class="lv"><ListView bind:values={s.list} /></div>
      </div>
    </section>
  {/each}
</div>

<style>
  .toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 8px 0 18px; color: var(--text-2); font-size: 14px; }
  .theme { font: 500 13px var(--font); color: var(--text); background: var(--panel-2); border: 1px solid var(--line-2); border-radius: 9px; padding: 7px 14px; cursor: pointer; }
  .cols { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
  .col { border-radius: 16px; border: 1px solid var(--line); overflow: hidden; background: var(--panel); }
  header { display: flex; flex-direction: column; gap: 3px; padding: 12px 16px; border-bottom: 1px solid var(--line); }
  header code { font-size: 11px; color: var(--text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .surface { display: flex; flex-direction: column; align-items: center; gap: 26px; padding: 28px 12px; background: var(--q-window); transition: background .3s; }
  .stack { display: flex; flex-direction: column; gap: 10px; align-items: center; }
  @media (max-width: 1400px) { .cols { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (max-width: 700px) { .cols { grid-template-columns: 1fr; } }
</style>
