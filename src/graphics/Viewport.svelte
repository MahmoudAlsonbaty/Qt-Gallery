<script lang="ts">
  import type { Snippet } from 'svelte';
  import { W, H } from './types';

  // A 640 × 400 stage that scales down to fit, so stage code can work in Qt's pixel
  // coordinates and match the generated QML one to one.
  let { children }: { children: Snippet } = $props();
  let width = $state(W);
  const k = $derived(Math.min(1, width / W));
</script>

<div class="vp" bind:clientWidth={width} style:height="{H * k}px">
  <div class="inner" style:transform="scale({k})">
    {@render children()}
  </div>
</div>

<style>
  .vp { position: relative; width: 100%; overflow: hidden; }
  .inner { position: absolute; left: 0; top: 0; width: 640px; height: 400px; transform-origin: 0 0; }
</style>
