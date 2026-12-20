<script lang="ts">
  import RecipeFrame from '../RecipeFrame.svelte';
  import { run } from '../../anim/tween.svelte';
  import { lerpColor } from '../../anim/easing';
  import '../../anim/anim.css';

  let fields = $state([
    { label: 'Name', value: 'Ada Lovelace', changed: false },
    { label: 'Email', value: 'ada@example.com', changed: true },
    { label: 'City', value: 'London', changed: false },
    { label: 'Phone', value: '+44 20 7946 0000', changed: true },
  ]);
  let flash = $state('#00000000');
  let ctrl: AbortController | undefined;
  function save() {
    ctrl?.abort();
    ctrl = new AbortController();
    run({ duration: 900, easing: 'InQuad' }, (e) => (flash = lerpColor('#fff3b0', '#00fff3b0', e)), ctrl.signal);
  }

  const code = `import QtQuick
import QtQuick.Controls

Column {
    width: 300
    spacing: 4

    component Field: Rectangle {
        property alias label: l.text
        property alias value: v.text
        width: parent.width; height: 34; radius: 6
        color: "transparent"
        Label { id: l; x: 10; anchors.verticalCenter: parent.verticalCenter; opacity: 0.6 }
        Label { id: v; x: 80; anchors.verticalCenter: parent.verticalCenter }
    }

    Field { label: "Name";  value: "Ada Lovelace" }
    Field { id: email; label: "Email"; value: "ada@example.com" }
    Field { label: "City";  value: "London" }
    Field { id: phone; label: "Phone"; value: "+44 20 7946 0000" }

    // One animation, two targets: only the fields that changed flash.
    PropertyAnimation {
        id: flash
        targets: [email, phone]
        property: "color"
        from: "#fff3b0"; to: "#00fff3b0"   // the same yellow, fully transparent
        duration: 900; easing.type: Easing.InQuad
    }

    Button { text: "Save"; onClicked: flash.restart() }
}`;
</script>

<RecipeFrame title="Flash the fields that changed" {code}>
  <div class="form">
    {#each fields as f}
      <div class="row" style:background={f.changed ? flash : 'transparent'}>
        <span class="l">{f.label}</span><span class="v">{f.value}</span>
      </div>
    {/each}
    <button class="an-btn go" onclick={save}>Save</button>
  </div>
</RecipeFrame>

<style>
  .form { display: flex; flex-direction: column; gap: 4px; width: 250px; }
  .row { box-sizing: border-box; display: flex; align-items: center; height: 34px; border-radius: 6px; padding: 0 10px; font: 13px var(--q-font); color: var(--q-text); }
  .l { width: 64px; opacity: 0.6; }
  .form :global(.an-btn) { align-self: flex-start; margin-top: 6px; }
</style>
