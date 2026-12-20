<script lang="ts">
  import RecipeFrame from '../RecipeFrame.svelte';
  import { run } from '../../anim/tween.svelte';
  import { rotationDelta } from '../../anim/rotation';
  import '../../anim/anim.css';

  // `rotation` is what the needle shows; `heading` what the sensor says (0…359).
  let heading = $state(350);
  let rotation = $state(350);
  let shortest = $state(true);
  let ctrl: AbortController | undefined;
  function setHeading(h: number) {
    heading = ((h % 360) + 360) % 360;
    ctrl?.abort();
    ctrl = new AbortController();
    const from = rotation;
    const d = shortest ? rotationDelta(from, heading, 'Shortest') : heading - from;
    run({ duration: 500, easing: 'OutCubic' }, (e) => (rotation = from + d * e), ctrl.signal);
  }
  const STEPS = [15, 340, 90, 270];
  let i = 0;
  const next = () => setHeading(STEPS[i++ % STEPS.length]);

  const code = `import QtQuick
import QtQuick.Controls

Item {
    width: 220; height: 260
    property real heading: 350          // from a sensor: 0…359

    Rectangle {
        id: dial
        width: 180; height: 180; radius: 90
        anchors.horizontalCenter: parent.horizontalCenter
        color: "transparent"; border.color: "#888"; border.width: 2
        Label { text: "N"; anchors.horizontalCenter: parent.horizontalCenter; y: 6; font.bold: true }

        Rectangle {
            width: 6; height: 70; radius: 3; color: "#e5484d"
            x: (dial.width - width) / 2; y: dial.height / 2 - height
            transformOrigin: Item.Bottom
            rotation: heading
            Behavior on rotation {
                RotationAnimation {
                    direction: RotationAnimation.Shortest   // 350 → 15 turns 25°, through north
                    duration: 500; easing.type: Easing.OutCubic
                }
            }
        }
    }
    Button {
        anchors.bottom: parent.bottom
        anchors.horizontalCenter: parent.horizontalCenter
        text: "New heading"
        property int i: 0
        onClicked: heading = [15, 340, 90, 270][i++ % 4]
    }
}`;
</script>

<RecipeFrame title="A compass needle" {code}>
  <div class="wrap">
    <svg viewBox="0 0 150 150" width="150" height="150" role="img" aria-label="Compass">
      <circle cx="75" cy="75" r="68" class="face" />
      <text x="75" y="20" class="n">N</text>
      <text x="132" y="79" class="c">E</text>
      <text x="75" y="138" class="c">S</text>
      <text x="18" y="79" class="c">W</text>
      <g style="transform: rotate({rotation}deg); transform-origin: 75px 75px">
        <polygon points="70,75 75,22 80,75" fill="#e5484d" />
        <polygon points="70,75 75,120 80,75" class="tail" />
      </g>
      <circle cx="75" cy="75" r="5" class="hub" />
    </svg>
    <span class="an-hint">heading {heading.toFixed(0)}° · rotation {rotation.toFixed(0)}°</span>
    <div class="row">
      <button class="an-btn go" onclick={next}>New heading</button>
      <button class="an-btn" class:sel={!shortest} onclick={() => (shortest = !shortest)}>{shortest ? 'Shortest' : 'Numerical'}</button>
    </div>
  </div>
</RecipeFrame>

<style>
  .wrap { display: flex; flex-direction: column; align-items: center; gap: 8px; }
  .row { display: flex; gap: 6px; }
  .face { fill: color-mix(in srgb, var(--q-text) 4%, transparent); stroke: color-mix(in srgb, var(--q-text) 35%, transparent); stroke-width: 2; }
  .n, .c { font: 700 11px var(--q-font); text-anchor: middle; fill: var(--q-text); }
  .c { font-weight: 500; fill: var(--q-text-dim); }
  .tail { fill: color-mix(in srgb, var(--q-text) 45%, transparent); }
  .hub { fill: var(--q-window); stroke: var(--q-text); stroke-width: 1.5; }
</style>
