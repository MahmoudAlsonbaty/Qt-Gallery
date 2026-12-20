<script lang="ts">
  import RecipeFrame from '../RecipeFrame.svelte';
  import { easing } from '../../anim/easing';
  import '../../anim/anim.css';

  let live = $state(true);
  let t = $state(0);
  const ease = easing('OutQuad');
  $effect(() => {
    if (!live) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      t = ((now - t0) % 1200) / 1200;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  });
  const e = $derived(live ? ease(t) : 0);

  const code = `import QtQuick
import QtQuick.Controls

Row {
    id: indicator
    property bool recording: true   // bind to your recorder
    spacing: 10
    Item {
        width: 14; height: 14
        anchors.verticalCenter: parent.verticalCenter

        Rectangle {                     // the expanding ring
            id: ring
            anchors.centerIn: parent
            width: 14; height: 14; radius: 7
            color: "#ff4d5e"
            visible: indicator.recording

            NumberAnimation on scale {
                from: 1; to: 2.6
                duration: 1200
                easing.type: Easing.OutQuad
                loops: Animation.Infinite
                running: indicator.recording
            }
            NumberAnimation on opacity {
                from: 0.6; to: 0
                duration: 1200
                easing.type: Easing.OutQuad
                loops: Animation.Infinite
                running: indicator.recording
            }
        }
        Rectangle {                     // the solid dot
            anchors.centerIn: parent
            width: 14; height: 14; radius: 7
            color: indicator.recording ? "#ff4d5e" : "gray"
        }
    }
    Label { text: indicator.recording ? "LIVE" : "Offline" }
}`;
</script>

<RecipeFrame title="A pulsing LIVE indicator" {code}>
  <div class="wrap">
    <div class="badge">
      <span class="dot-wrap">
        {#if live}<i class="ring" style:transform="scale({1 + 1.6 * e})" style:opacity={0.6 * (1 - e)}></i>{/if}
        <i class="dot" class:off={!live}></i>
      </span>
      <b>{live ? 'LIVE' : 'Offline'}</b>
    </div>
    <button class="an-btn" onclick={() => (live = !live)}>{live ? 'Stop recording' : 'Go live'}</button>
  </div>
</RecipeFrame>

<style>
  .wrap { display: flex; flex-direction: column; align-items: center; gap: 22px; }
  .badge { display: flex; align-items: center; gap: 10px; font: 700 15px var(--q-font); color: var(--q-text); letter-spacing: 0.06em; }
  .dot-wrap { position: relative; width: 14px; height: 14px; }
  .dot-wrap i { position: absolute; inset: 0; border-radius: 50%; background: #ff4d5e; }
  .dot.off { background: #8b8d8f; }
</style>
