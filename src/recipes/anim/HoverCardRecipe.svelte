<script lang="ts">
  import RecipeFrame from '../RecipeFrame.svelte';
  import { Animated } from '../../anim/tween.svelte';
  import '../../anim/anim.css';

  const items = [
    { title: 'Qt Quick 3D', sub: 'Scenes, materials, lights', hue: '#41cd52' },
    { title: 'Qt Charts', sub: 'Lines, bars, pies', hue: '#5aa8ff' },
    { title: 'Qt Multimedia', sub: 'Audio, video, camera', hue: '#ff7ab6' },
  ];
  const lift = items.map(() => new Animated(0, { duration: 180, easing: 'OutCubic' }));

  const code = `import QtQuick
import QtQuick.Controls
import QtQuick.Effects

ItemDelegate {
    id: card
    width: 150; height: 110

    // One number drives the whole hover effect
    property real lift: hovered ? 1 : 0
    Behavior on lift { NumberAnimation { duration: 180; easing.type: Easing.OutCubic } }

    scale: 1 + 0.04 * lift
    transform: Translate { y: -6 * card.lift }

    background: Rectangle {
        radius: 12
        color: palette.base
        border.color: Qt.rgba(palette.highlight.r, palette.highlight.g, palette.highlight.b, card.lift)
        layer.enabled: true
        layer.effect: MultiEffect {
            shadowEnabled: true
            shadowBlur: 0.4 + 0.6 * card.lift
            shadowVerticalOffset: 2 + 10 * card.lift
            shadowOpacity: 0.25 + 0.25 * card.lift
        }
    }
}`;
</script>

<RecipeFrame title="Cards that lift on hover" {code}>
  <div class="cards">
    {#each items as it, i}
      {@const l = lift[i].value}
      <div
        class="card"
        role="button"
        tabindex="0"
        onpointerenter={() => lift[i].set(1)}
        onpointerleave={() => lift[i].set(0)}
        style:transform="translateY({-6 * l}px) scale({1 + 0.04 * l})"
        style:box-shadow="0 {2 + 10 * l}px {8 + 18 * l}px -6px rgba(0,0,0,{0.25 + 0.25 * l})"
        style:border-color="color-mix(in srgb, {it.hue} {l * 100}%, color-mix(in srgb, var(--q-text) 12%, transparent))"
      >
        <i style:background={it.hue}></i>
        <b>{it.title}</b>
        <span>{it.sub}</span>
      </div>
    {/each}
  </div>
</RecipeFrame>

<style>
  .cards { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }
  .card {
    width: 110px; padding: 14px 12px; border-radius: 12px; border: 1.5px solid; cursor: pointer;
    background: var(--q-window); display: flex; flex-direction: column; gap: 5px; font-family: var(--q-font);
  }
  .card i { width: 22px; height: 22px; border-radius: 6px; }
  .card b { font-size: 13px; color: var(--q-text); }
  .card span { font-size: 11px; color: var(--q-text-dim); }
</style>
