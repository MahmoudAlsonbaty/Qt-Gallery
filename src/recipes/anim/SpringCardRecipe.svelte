<script lang="ts">
  import RecipeFrame from '../RecipeFrame.svelte';
  import { stepSpring, type SpringState } from '../../anim/spring';
  import '../../anim/anim.css';

  const params = { spring: 4, damping: 0.25, mass: 1, epsilon: 0.25, velocity: 0, modulus: 0 };
  const sx: SpringState = { value: 0, velocity: 0, to: 0 };
  const sy: SpringState = { value: 0, velocity: 0, to: 0 };
  let pos = $state({ x: 0, y: 0 });
  let dragging = $state(false);
  let start = { x: 0, y: 0, px: 0, py: 0 };
  let raf = 0;

  function down(e: PointerEvent) {
    cancelAnimationFrame(raf);
    dragging = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    start = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y };
  }
  function move(e: PointerEvent) {
    if (!dragging) return;
    pos = { x: start.px + e.clientX - start.x, y: start.py + e.clientY - start.y };
  }
  function up() {
    if (!dragging) return;
    dragging = false;
    // Released: enable the Behavior and send the card home.
    sx.value = pos.x; sy.value = pos.y;
    sx.velocity = 0; sy.velocity = 0;
    sx.to = 0; sy.to = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const ms = Math.floor((now - last) / 16) * 16;
      if (ms > 0) last += ms;
      const doneX = stepSpring(sx, params, ms);
      const doneY = stepSpring(sy, params, ms);
      const done = doneX && doneY;
      pos = { x: sx.value, y: sy.value };
      if (!done) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  const code = `import QtQuick
import QtQuick.Controls

Item {
    Rectangle {
        id: card
        width: 150; height: 90; radius: 14
        color: "#2a2f3a"
        // home position
        x: (parent.width - width) / 2
        y: (parent.height - height) / 2

        DragHandler {
            id: drag
            // While dragging, the card follows the finger 1:1.
            // On release, we put it back at home…
            onActiveChanged: if (!active) {
                card.x = Qt.binding(() => (card.parent.width - card.width) / 2)
                card.y = Qt.binding(() => (card.parent.height - card.height) / 2)
            }
        }

        // …and the springs animate it there. Off while dragging.
        Behavior on x {
            enabled: !drag.active
            SpringAnimation { spring: 4; damping: 0.25; epsilon: 0.25 }
        }
        Behavior on y {
            enabled: !drag.active
            SpringAnimation { spring: 4; damping: 0.25; epsilon: 0.25 }
        }

        Label { anchors.centerIn: parent; text: "Drag me"; color: "white" }
    }
}`;
</script>

<RecipeFrame title="Drag a card, it springs back home" {code}>
  <div class="area">
    <div class="home"></div>
    <div
      class="card"
      class:dragging
      style:transform="translate({pos.x}px, {pos.y}px) rotate({pos.x * 0.04}deg)"
      onpointerdown={down}
      onpointermove={move}
      onpointerup={up}
      onpointercancel={up}
      role="button"
      tabindex="0"
      aria-label="Drag me"
    >Drag me</div>
  </div>
</RecipeFrame>

<style>
  .area { position: relative; width: 100%; height: 200px; display: grid; place-items: center; }
  .home { position: absolute; width: 150px; height: 90px; border-radius: 14px; border: 1.5px dashed color-mix(in srgb, var(--q-text) 25%, transparent); }
  .card {
    position: absolute; width: 150px; height: 90px; border-radius: 14px; display: grid; place-items: center;
    background: linear-gradient(135deg, #353b48, #23272f); color: #fff; font: 600 14px var(--q-font);
    box-shadow: 0 10px 24px -8px rgba(0,0,0,.6); cursor: grab; touch-action: none; user-select: none;
  }
  .card.dragging { cursor: grabbing; box-shadow: 0 18px 36px -10px rgba(0,0,0,.7); }
</style>
