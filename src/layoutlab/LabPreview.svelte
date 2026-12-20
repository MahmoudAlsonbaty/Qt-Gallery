<script lang="ts">
  // A static, scaled-down render of a lab tree, for the cards on the home page.
  import NodeView from './NodeView.svelte';
  import { layoutTree, METRICS } from './engine';
  import { build, type Spec } from './tree';
  import { prefs } from '../lib/prefs.svelte';

  let { spec, width = 300, height = 150 }: { spec: Spec; width?: number; height?: number } = $props();

  const root = build(spec);
  const geo = $derived(layoutTree(root, (s, px) => s.length * px * 0.55, prefs.style));
  const g = $derived(geo.get(root.uid)!);
  const scale = $derived(Math.min(1, width / Math.max(1, g.w), height / Math.max(1, g.h)));
</script>

<div class="lab-preview" style:width="{g.w * scale}px" style:height="{g.h * scale}px" aria-hidden="true">
  <div class="inner" style:width="{g.w}px" style:height="{g.h}px" style:transform="scale({scale})" style:--lab-font="{METRICS[prefs.style].font}px">
    <NodeView node={root} {geo} selected={-1} hovered={null} guides={false} onselect={() => {}} onhover={() => {}} />
  </div>
</div>

<style>
  .lab-preview { position: relative; pointer-events: none; }
  .inner { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
</style>
