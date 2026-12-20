<script lang="ts">
  import type { Values } from '../lib/types';
  import GroupTimeline from '../anim/GroupTimeline.svelte';

  let { values = $bindable(), emit = () => {} }: { values: Values; emit?: (s: string, a?: string) => void } = $props();
</script>

<GroupTimeline bind:values {emit} mode="sequential" />
