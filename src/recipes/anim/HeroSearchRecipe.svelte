<script lang="ts">
  import RecipeFrame from '../RecipeFrame.svelte';
  import { Animated } from '../../anim/tween.svelte';
  import '../../anim/anim.css';

  // 0 = centred (hero), 1 = docked at the top (searching).
  const k = new Animated(0, { duration: 350, easing: 'InOutCubic' });
  let active = $state(false);
  let text = $state('');
  function set(on: boolean) {
    active = on;
    k.set(on ? 1 : 0);
  }
  const H = 200, BOX = 36, TOP = 10;
  const y = $derived((H - BOX) / 2 + (TOP - (H - BOX) / 2) * k.value);

  const code = `import QtQuick
import QtQuick.Controls

Item {
    id: page
    width: 320; height: 240

    Label {
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.bottom: search.top; anchors.bottomMargin: 12
        text: "Find anything"; font.pixelSize: 20
        opacity: search.activeFocus ? 0 : 1
        Behavior on opacity { NumberAnimation { duration: 200 } }
    }

    TextField {
        id: search
        width: 260
        placeholderText: "Search…"
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.verticalCenter: parent.verticalCenter
        anchors.topMargin: 10
        Keys.onEscapePressed: page.forceActiveFocus()
    }

    states: State {
        name: "searching"
        when: search.activeFocus
        AnchorChanges {
            target: search
            anchors.verticalCenter: undefined   // release the old anchor
            anchors.top: page.top
        }
    }
    transitions: Transition {
        AnchorAnimation { duration: 350; easing.type: Easing.InOutCubic }
    }
}`;
</script>

<RecipeFrame title="A search box that docks at the top" {code}>
  <div class="page">
    <div class="title" style="top:{y - 34}px; opacity:{1 - k.value}">Find anything</div>
    <input
      class="field"
      style="top:{y}px"
      placeholder="Search…"
      bind:value={text}
      onfocus={() => set(true)}
      onblur={() => set(false)}
      onkeydown={(e) => e.key === 'Escape' && (e.currentTarget as HTMLInputElement).blur()}
    />
    {#if active}
      <div class="results" style="opacity:{k.value}">
        {#each ['Recent: “anchor animation”', 'Recent: “states”', 'Recent: “transitions”'] as r}<div>{r}</div>{/each}
      </div>
    {/if}
    <span class="an-hint tip">{active ? 'Esc or click outside to go back' : 'click the field'}</span>
  </div>
</RecipeFrame>

<style>
  .page { position: relative; width: 270px; height: 200px; border-radius: 12px; overflow: hidden; border: 1.5px solid color-mix(in srgb, var(--q-text) 15%, transparent); }
  .title { position: absolute; left: 0; right: 0; text-align: center; font: 600 17px var(--q-font); color: var(--q-text); pointer-events: none; }
  .field {
    position: absolute; left: 12px; right: 12px; height: 36px; box-sizing: border-box; padding: 0 12px; border-radius: 8px;
    border: 1.5px solid color-mix(in srgb, var(--q-text) 22%, transparent); background: var(--q-window); color: var(--q-text); font: 13px var(--q-font); outline: none;
  }
  .field:focus { border-color: #41cd52; }
  .results { position: absolute; left: 12px; right: 12px; top: 56px; display: flex; flex-direction: column; gap: 6px; font: 12px var(--q-font); color: var(--q-text-dim); }
  .tip { position: absolute; left: 0; right: 0; bottom: 8px; }
</style>
