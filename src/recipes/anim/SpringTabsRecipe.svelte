<script lang="ts">
  import RecipeFrame from '../RecipeFrame.svelte';
  import { stepSpring, type SpringState } from '../../anim/spring';
  import '../../anim/anim.css';

  const tabs = ['Home', 'Discover', 'Library', 'Profile'];
  const TW = 76;
  let current = $state(0);
  let x = $state(0);
  const s: SpringState = { value: 0, velocity: 0, to: 0 };
  const params = { spring: 3, damping: 0.25, mass: 1, epsilon: 0.25, velocity: 0, modulus: 0 };
  let raf = 0;
  let running = false;

  function select(i: number) {
    current = i;
    s.to = i * TW;
    if (running) return; // already in flight: the spring keeps its speed and simply re-aims
    running = true;
    let last = performance.now();
    const tick = (now: number) => {
      const ms = Math.floor((now - last) / 16) * 16;
      if (ms > 0) last += ms;
      const done = stepSpring(s, params, ms);
      x = s.value;
      if (done) running = false;
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  $effect(() => () => cancelAnimationFrame(raf));

  const code = `import QtQuick
import QtQuick.Controls

TabBar {
    id: bar
    TabButton { text: "Home" }
    TabButton { text: "Discover" }
    TabButton { text: "Library" }
    TabButton { text: "Profile" }

    // Replace the style's highlight with a springy underline
    Rectangle {
        parent: bar
        z: 1
        height: 3; radius: 1.5
        color: "#41cd52"
        y: bar.height - height
        width: bar.currentItem ? bar.currentItem.width : 0
        x: bar.currentItem ? bar.currentItem.x : 0

        Behavior on x { SpringAnimation { spring: 3; damping: 0.25; epsilon: 0.25 } }
    }
}`;
</script>

<RecipeFrame title="A springy tab indicator" {code}>
  <div class="wrap">
    <div class="bar">
      {#each tabs as t, i}
        <button class:sel={current === i} onclick={() => select(i)}>{t}</button>
      {/each}
      <i style:transform="translateX({x}px)"></i>
    </div>
    <p class="an-hint">Click the tabs quickly, back and forth.</p>
  </div>
</RecipeFrame>

<style>
  .wrap { display: flex; flex-direction: column; align-items: center; gap: 14px; }
  .bar { position: relative; display: flex; border-bottom: 1px solid color-mix(in srgb, var(--q-text) 12%, transparent); }
  button {
    width: 76px; height: 40px; border: none; background: none; cursor: pointer;
    font: 500 13px var(--q-font); color: var(--q-text-dim);
  }
  button.sel { color: var(--q-text); }
  i { position: absolute; left: 0; bottom: -1px; width: 76px; height: 3px; border-radius: 1.5px; background: #41cd52; }
  p { margin: 0; }
</style>
