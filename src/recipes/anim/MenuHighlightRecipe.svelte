<script lang="ts">
  import { onDestroy } from 'svelte';
  import RecipeFrame from '../RecipeFrame.svelte';
  import { retarget, smoothedState, stepSmoothed, SMOOTHED_DEFAULTS } from '../../anim/smoothed';
  import '../../anim/anim.css';

  const ITEMS = ['Inbox', 'Starred', 'Snoozed', 'Sent', 'Drafts'];
  const ROW = 36;
  const params = { ...SMOOTHED_DEFAULTS, velocity: 900 };
  const st = smoothedState(0);
  let y = $state(0);
  let current = $state(0);
  let raf = 0, last = 0;
  const caf = (id: number) => {
    if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(id);
  };
  onDestroy(() => caf(raf));
  function hover(i: number) {
    current = i;
    retarget(st, i * ROW, params);
    if (!raf) {
      last = performance.now();
      const tick = (now: number) => {
        const done = stepSmoothed(st, Math.min(0.05, (now - last) / 1000));
        last = now;
        y = st.value;
        raf = done ? 0 : requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
  }

  const code = `import QtQuick
import QtQuick.Controls

Item {
    width: 200; height: 200

    Rectangle {                         // the highlight, behind the labels
        id: highlight
        width: parent.width; height: 36; radius: 8
        color: "#3341cd52"
        y: column.current * 36
        Behavior on y { SmoothedAnimation { velocity: 900 } }
    }

    Column {
        id: column
        property int current: 0
        width: parent.width
        Repeater {
            model: ["Inbox", "Starred", "Snoozed", "Sent", "Drafts"]
            Label {
                width: column.width; height: 36
                leftPadding: 14; verticalAlignment: Text.AlignVCenter
                text: modelData
                HoverHandler { onHoveredChanged: if (hovered) column.current = index }
            }
        }
    }
}`;
</script>

<RecipeFrame title="A highlight that follows the pointer" {code}>
  <div class="menu" role="menu" tabindex="-1">
    <div class="hl" style="transform:translateY({y}px)"></div>
    {#each ITEMS as it, i}
      <div class="item" class:cur={i === current} role="menuitem" tabindex="-1" onpointerenter={() => hover(i)}>{it}</div>
    {/each}
  </div>
</RecipeFrame>

<style>
  .menu { position: relative; width: 190px; padding: 0; }
  .hl { position: absolute; left: 0; right: 0; top: 0; height: 36px; border-radius: 8px; background: color-mix(in srgb, #41cd52 22%, transparent); }
  .item { position: relative; height: 36px; padding-left: 14px; display: flex; align-items: center; font: 13px var(--q-font); color: var(--q-text-dim); cursor: default; }
  .item.cur { color: var(--q-text); }
</style>
