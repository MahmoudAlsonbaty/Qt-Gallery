<script lang="ts">
  import RecipeFrame from '../RecipeFrame.svelte';
  import { run } from '../../anim/tween.svelte';
  import '../../anim/anim.css';

  let ty = $state(40), op = $state(0), sc = $state(0.92);
  let ctrl: AbortController | undefined;
  function play() {
    ctrl?.abort();
    const c = (ctrl = new AbortController());
    // three tracks, started together
    run({ duration: 450, easing: 'OutCubic' }, (e) => (ty = 40 * (1 - e)), c.signal);
    run({ duration: 250, easing: 'Linear' }, (e) => (op = e), c.signal);
    run({ duration: 500, easing: 'OutBack', overshoot: 1.2 }, (e) => (sc = 0.92 + 0.08 * e), c.signal);
  }
  $effect(() => {
    play();
    return () => ctrl?.abort();
  });

  const code = `import QtQuick
import QtQuick.Controls

Pane {
    id: card
    opacity: 0
    scale: 0.92
    transform: Translate { id: shift; y: 40 }

    Component.onCompleted: flyIn.start()

    ParallelAnimation {
        id: flyIn
        NumberAnimation { target: shift; property: "y"; to: 0; duration: 450; easing.type: Easing.OutCubic }
        NumberAnimation { target: card; property: "opacity"; to: 1; duration: 250 }
        NumberAnimation {
            target: card; property: "scale"; to: 1; duration: 500
            easing.type: Easing.OutBack; easing.overshoot: 1.2
        }
    }
}`;
</script>

<RecipeFrame title="A card that flies in" {code}>
  <div class="wrap">
    <div class="card" style:transform="translateY({ty}px) scale({sc})" style:opacity={op}>
      <b>Welcome to Qt 6</b>
      <span>Three animations, one gesture.</span>
    </div>
    <button class="an-btn go" onclick={play}>Replay</button>
  </div>
</RecipeFrame>

<style>
  .wrap { display: flex; flex-direction: column; align-items: center; gap: 18px; }
  .card {
    width: 220px; padding: 18px; border-radius: 14px; display: flex; flex-direction: column; gap: 4px;
    background: linear-gradient(135deg, #353b48, #23272f); color: #fff; font-family: var(--q-font);
    box-shadow: 0 12px 28px -10px rgba(0,0,0,.6);
  }
  .card b { font-size: 15px; }
  .card span { font-size: 12px; opacity: 0.7; }
</style>
