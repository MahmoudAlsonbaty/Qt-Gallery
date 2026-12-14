<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  const running = $derived(values.running !== false);
  const enabled = $derived(values.enabled !== false);
  const visible = $derived(values.visible !== false);
  const size = $derived(Number(values.size ?? 48));
  const opacity = $derived(Number(values.opacity ?? 1));
  const color = $derived(values['palette.dark'] && String(values['palette.dark']).toLowerCase() !== '#353637' ? String(values['palette.dark']) : undefined);
  // Basic and Fusion draw a ring of dots; Material draws an arc.
  const dots = Array.from({ length: 8 }, (_, i) => i);

  // `running: loader.status === Loader.Loading` is the usual binding; this fakes a 2 s load.
  let timer: ReturnType<typeof setTimeout> | undefined;
  function fakeLoad() {
    clearTimeout(timer);
    values.running = true;
    emit('runningChanged', 'running: true');
    timer = setTimeout(() => {
      values.running = false;
      emit('runningChanged', 'running: false');
    }, 2000);
  }
  onDestroy(() => clearTimeout(timer));
</script>

<div class="qt-busy-wrap">
  <div class:ghost={!visible}>
    <div
      class="qt-busy"
      class:running
      class:hidden={!visible}
      class:disabled={!enabled}
      style:--size="{size}px"
      style:--busy-color={color}
      style:opacity
      role="progressbar"
      aria-busy={running}
      aria-label="Busy"
    >
      <span class="bg" data-part="background"></span>
      <span class="spinner" data-part="contentItem">
        <span class="arc"></span>
        <span class="ring">
          {#each dots as d}<i style:--i={d}></i>{/each}
        </span>
      </span>
    </div>
  </div>
  <button type="button" class="qt-demo-btn" onclick={fakeLoad}>▶ Fake a 2 s load</button>
</div>
