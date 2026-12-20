<script lang="ts">
  import RecipeFrame from '../RecipeFrame.svelte';
  import { run } from '../../anim/tween.svelte';
  import '../../anim/anim.css';

  let liked = $state(false);
  let s = $state(1), ring = $state(0), count = $state(41);
  let ctrl: AbortController | undefined;

  async function toggle() {
    liked = !liked;
    count += liked ? 1 : -1;
    ctrl?.abort();
    const c = (ctrl = new AbortController());
    if (!liked) {
      await run({ duration: 150 }, (e) => (s = 1 - 0.1 * (1 - e)), c.signal);
      return;
    }
    // step 1: squash
    await run({ duration: 90, easing: 'InQuad' }, (e) => (s = 1 - 0.3 * e), c.signal);
    if (c.signal.aborted) return;
    // step 2: pop + ring, in parallel
    run({ duration: 400, easing: 'OutBack', overshoot: 3 }, (e) => (s = 0.7 + 0.3 * e), c.signal);
    await run({ duration: 500, easing: 'OutCubic' }, (e) => (ring = e), c.signal);
    ring = 0;
  }

  const code = `import QtQuick
import QtQuick.Controls

AbstractButton {
    id: like
    checkable: true
    width: 48; height: 48

    Rectangle {                    // the ring
        id: ring
        anchors.centerIn: parent
        width: 40; height: 40; radius: 20
        color: "transparent"; border.color: "#ff4d6d"; border.width: 3
        opacity: 0
    }
    Text {
        id: heart
        anchors.centerIn: parent
        text: like.checked ? "♥" : "♡"
        color: like.checked ? "#ff4d6d" : "gray"
        font.pixelSize: 30
    }

    onToggled: if (checked) burst.restart()

    SequentialAnimation {
        id: burst
        NumberAnimation { target: heart; property: "scale"; to: 0.7; duration: 90; easing.type: Easing.InQuad }
        ParallelAnimation {
            NumberAnimation {
                target: heart; property: "scale"; to: 1; duration: 400
                easing.type: Easing.OutBack; easing.overshoot: 3
            }
            NumberAnimation { target: ring; property: "scale"; from: 0.6; to: 1.8; duration: 500; easing.type: Easing.OutCubic }
            NumberAnimation { target: ring; property: "opacity"; from: 1; to: 0; duration: 500; easing.type: Easing.OutCubic }
        }
    }
}`;
</script>

<RecipeFrame title="A like button with a burst" {code}>
  <div class="wrap">
    <button class="like" onclick={toggle} aria-pressed={liked} aria-label="Like">
      {#if ring > 0}<i class="ring" style:transform="scale({0.6 + 1.2 * ring})" style:opacity={1 - ring}></i>{/if}
      <span class:on={liked} style:transform="scale({s})">{liked ? '♥' : '♡'}</span>
    </button>
    <b>{count}</b>
  </div>
</RecipeFrame>

<style>
  .wrap { display: flex; align-items: center; gap: 8px; font: 600 15px var(--q-font); color: var(--q-text); }
  .like { position: relative; width: 56px; height: 56px; border: none; background: none; cursor: pointer; display: grid; place-items: center; }
  .like span { font-size: 34px; line-height: 1; color: #8b8d8f; display: block; }
  .like span.on { color: #ff4d6d; }
  .ring { position: absolute; left: 8px; top: 8px; width: 40px; height: 40px; border-radius: 50%; border: 3px solid #ff4d6d; box-sizing: border-box; }
</style>
