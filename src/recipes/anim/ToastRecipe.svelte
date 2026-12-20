<script lang="ts">
  import RecipeFrame from '../RecipeFrame.svelte';
  import { run, wait } from '../../anim/tween.svelte';
  import '../../anim/anim.css';

  let y = $state(1); // 1 = hidden below, 0 = shown
  let visible = $state(false);
  let phase = $state('');
  let n = $state(0);
  let ctrl: AbortController | undefined;

  async function show() {
    ctrl?.abort();
    const c = (ctrl = new AbortController());
    n++;
    visible = true; // PropertyAction
    phase = 'slide in';
    await run({ duration: 300, easing: 'OutBack' }, (e) => (y = 1 - e), c.signal);
    if (c.signal.aborted) return;
    phase = 'pause 2000';
    await wait(2000, c.signal);
    if (c.signal.aborted) return;
    phase = 'slide out';
    await run({ duration: 250, easing: 'InCubic' }, (e) => (y = e), c.signal);
    if (c.signal.aborted) return;
    visible = false; // PropertyAction
    phase = '';
  }

  const code = `import QtQuick
import QtQuick.Controls

Item {
    width: 400; height: 300

    Button { anchors.centerIn: parent; text: "Save file"; onClicked: toast.show("✓ Saved draft") }

    Rectangle {
        id: toast
        property alias text: label.text
        width: 260; height: 44; radius: 10
        color: "#2a2f3a"
        anchors.horizontalCenter: parent.horizontalCenter
        y: parent.height                      // parked below the window
        visible: false

        Label { id: label; anchors.centerIn: parent; color: "white" }

        function show(message) {
            text = message
            anim.restart()
        }

        SequentialAnimation {
            id: anim
            PropertyAction { target: toast; property: "visible"; value: true }
            NumberAnimation {
                target: toast; property: "y"
                to: toast.parent.height - toast.height - 20
                duration: 300; easing.type: Easing.OutBack
            }
            PauseAnimation { duration: 2000 }   // reading time
            NumberAnimation {
                target: toast; property: "y"
                to: toast.parent.height
                duration: 250; easing.type: Easing.InCubic
            }
            PropertyAction { target: toast; property: "visible"; value: false }
        }
    }
}`;
</script>

<RecipeFrame title="A toast notification" {code}>
  <div class="phone">
    <button class="an-btn go" onclick={show}>Save file</button>
    <span class="an-hint">{phase ? `step: ${phase}` : ' '}</span>
    {#if visible}
      <div class="toast" style:transform="translate(-50%, {y * 70}px)">✓ Saved draft #{n}</div>
    {/if}
  </div>
</RecipeFrame>

<style>
  .phone {
    position: relative; width: 240px; height: 190px; border-radius: 16px; overflow: hidden;
    border: 1.5px solid color-mix(in srgb, var(--q-text) 15%, transparent);
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
  }
  .toast {
    position: absolute; left: 50%; bottom: 14px; padding: 11px 16px; border-radius: 10px; white-space: nowrap;
    background: #2a2f3a; color: #fff; font: 500 13px var(--q-font); box-shadow: 0 8px 20px -6px rgba(0,0,0,.5);
  }
</style>
