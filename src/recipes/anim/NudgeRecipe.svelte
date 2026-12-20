<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import RecipeFrame from '../RecipeFrame.svelte';
  import { easing } from '../../anim/easing';
  import '../../anim/anim.css';

  // SequentialAnimation (infinite) { wiggle: 4 × 80 ms; PauseAnimation { 3000 } }
  const WIGGLE = [8, -8, 5, 0];
  const STEP = 80, REST = 3000;
  const LOOP = WIGGLE.length * STEP + REST;
  const fn = easing('InOutQuad');
  let t = $state(0);
  let raf = 0;
  onMount(() => {
    const t0 = performance.now();
    const tick = (now: number) => {
      t = (now - t0) % LOOP;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });
  onDestroy(() => {
    if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(raf);
  });
  const rot = $derived.by(() => {
    const i = Math.floor(t / STEP);
    if (i >= WIGGLE.length) return 0;
    const prev = i ? WIGGLE[i - 1] : 0;
    return prev + (WIGGLE[i] - prev) * fn((t - i * STEP) / STEP);
  });
  const resting = $derived(t >= WIGGLE.length * STEP);

  const code = `import QtQuick
import QtQuick.Controls

Button {
    id: cta
    text: "Finish setup"

    SequentialAnimation on rotation {
        loops: Animation.Infinite
        running: !setupDone                  // stop nagging once it's done
        NumberAnimation { to: 8;  duration: 80; easing.type: Easing.InOutQuad }
        NumberAnimation { to: -8; duration: 80; easing.type: Easing.InOutQuad }
        NumberAnimation { to: 5;  duration: 80; easing.type: Easing.InOutQuad }
        NumberAnimation { to: 0;  duration: 80; easing.type: Easing.InOutQuad }
        PauseAnimation { duration: 3000 }    // rest before the next nudge
    }

    property bool setupDone: false
    onClicked: setupDone = true
}`;
</script>

<RecipeFrame title="A nudge with a rest in between" {code}>
  <div class="wrap">
    <button class="an-btn go cta" style="transform:rotate({rot}deg)">Finish setup</button>
    <span class="an-hint">{resting ? `PauseAnimation: resting ${((LOOP - t) / 1000).toFixed(1)} s` : 'wiggle'}</span>
  </div>
</RecipeFrame>

<style>
  .wrap { display: flex; flex-direction: column; align-items: center; gap: 14px; }
  .cta { height: 36px; padding: 0 18px; font-size: 13px; }
</style>
