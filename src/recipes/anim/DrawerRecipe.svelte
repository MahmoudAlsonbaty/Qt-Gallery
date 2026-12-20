<script lang="ts">
  import RecipeFrame from '../RecipeFrame.svelte';
  import { Animated } from '../../anim/tween.svelte';
  import '../../anim/anim.css';

  let open = $state(false);
  // reversible: the closing animation is the opening one, played backwards
  const p = new Animated(0, { duration: 280, easing: 'OutCubic' });
  function toggle() {
    open = !open;
    // played backwards, OutCubic from 1 to 0 is InCubic
    p.set(open ? 1 : 0, { easing: open ? 'OutCubic' : 'InCubic' });
  }

  const code = `import QtQuick
import QtQuick.Controls

Item {
    id: root
    state: ""                                   // "" = closed, "open"

    Rectangle {
        id: scrim
        anchors.fill: parent
        color: "black"; opacity: 0
        visible: opacity > 0
        TapHandler { onTapped: root.state = "" }
    }
    Rectangle {
        id: drawer
        width: 200; height: parent.height
        x: -width
        color: "#22262e"
    }
    ToolButton { text: "☰"; onClicked: root.state = "open" }

    states: State {
        name: "open"
        PropertyChanges { drawer.x: 0; scrim.opacity: 0.45 }
    }
    transitions: Transition {
        from: ""; to: "open"
        reversible: true                        // closing = this, backwards
        NumberAnimation { properties: "x,opacity"; duration: 280; easing.type: Easing.OutCubic }
    }
}`;
</script>

<RecipeFrame title="A drawer with one reversible transition" {code}>
  <div class="app">
    <div class="bar"><button class="menu" onclick={toggle} aria-label="Menu">☰</button><span>Inbox</span></div>
    <div class="list">{#each Array(5) as _, i}<div class="item"><i></i><span style:width="{60 + ((i * 37) % 30)}%"></span></div>{/each}</div>
    {#if p.value > 0.001}
      <div class="scrim" style:opacity={0.45 * p.value} onclick={toggle} role="presentation"></div>
    {/if}
    <nav class="drawer" style:transform="translateX({(p.value - 1) * 100}%)">
      <b>Mail</b><span>Inbox</span><span>Starred</span><span>Sent</span><span>Drafts</span>
    </nav>
  </div>
</RecipeFrame>

<style>
  .app { position: relative; width: 260px; height: 220px; border-radius: 12px; overflow: hidden; background: var(--q-window); border: 1.5px solid color-mix(in srgb, var(--q-text) 15%, transparent); font-family: var(--q-font); }
  .bar { display: flex; align-items: center; gap: 8px; height: 40px; padding: 0 8px; color: var(--q-text); font-size: 14px; font-weight: 600; border-bottom: 1px solid color-mix(in srgb, var(--q-text) 10%, transparent); }
  .menu { width: 30px; height: 30px; border: none; background: none; color: var(--q-text); font-size: 17px; cursor: pointer; border-radius: 6px; }
  .menu:hover { background: color-mix(in srgb, var(--q-text) 8%, transparent); }
  .list { padding: 8px 12px; display: flex; flex-direction: column; gap: 10px; }
  .item { display: flex; align-items: center; gap: 10px; }
  .item i { width: 22px; height: 22px; border-radius: 50%; background: color-mix(in srgb, var(--q-text) 15%, transparent); flex: none; }
  .item span { height: 8px; border-radius: 4px; background: color-mix(in srgb, var(--q-text) 12%, transparent); }
  .scrim { position: absolute; inset: 0; background: #000; }
  .drawer { position: absolute; left: 0; top: 0; bottom: 0; width: 170px; background: #22262e; color: #e8eaed; display: flex; flex-direction: column; gap: 4px; padding: 14px; font-size: 13px; box-shadow: 6px 0 20px rgba(0,0,0,.35); }
  .drawer b { font-size: 15px; margin-bottom: 8px; }
  .drawer span { padding: 6px 8px; border-radius: 6px; }
  .drawer span:first-of-type { background: rgba(65,205,82,.18); color: #7ee08a; }
</style>
