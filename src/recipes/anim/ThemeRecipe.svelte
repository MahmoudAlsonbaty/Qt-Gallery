<script lang="ts">
  import RecipeFrame from '../RecipeFrame.svelte';
  import { lerpColor } from '../../anim/easing';
  import { Animated } from '../../anim/tween.svelte';
  import '../../anim/anim.css';

  // One animated 0…1 value drives every color, which is what N Behaviors with the same duration amount to.
  const mix = new Animated(0, { duration: 400, easing: 'InOutQuad' });
  let dark = $state(false);
  function toggle() {
    dark = !dark;
    mix.set(dark ? 1 : 0);
  }
  const c = (light: string, darkC: string) => lerpColor(light, darkC, mix.value);

  const code = `import QtQuick
import QtQuick.Controls

Rectangle {
    id: root
    property bool dark: false

    color: dark ? "#16181d" : "#f4f5f7"
    Behavior on color { ColorAnimation { duration: 400; easing.type: Easing.InOutQuad } }

    Rectangle {                       // a card
        color: root.dark ? "#22262e" : "#ffffff"
        Behavior on color { ColorAnimation { duration: 400; easing.type: Easing.InOutQuad } }

        Text {
            text: "Settings"
            color: root.dark ? "#e8eaed" : "#1f2329"
            Behavior on color { ColorAnimation { duration: 400; easing.type: Easing.InOutQuad } }
        }
    }

    Switch {
        text: "Dark mode"
        onToggled: root.dark = checked    // one flip, every Behavior follows
    }
}`;
</script>

<RecipeFrame title="Light ↔ dark theme with Behavior on color" {code}>
  <div class="app" style:background={c('#f4f5f7', '#16181d')}>
    <div class="card" style:background={c('#ffffff', '#22262e')} style:border-color={c('#e3e5e8', '#2e333c')}>
      <b style:color={c('#1f2329', '#e8eaed')}>Settings</b>
      <span style:color={c('#6b7280', '#9aa0a6')}>Notifications, privacy and appearance</span>
      <div class="bar" style:background={c('#e3e5e8', '#2e333c')}><i style:background={c('#2f7cf6', '#8ab4f8')}></i></div>
    </div>
    <button class="toggle" onclick={toggle} style:background={c('#d0d4da', '#3b82f6')} aria-label="Dark mode">
      <i style:transform="translateX({mix.value * 18}px)"></i>
    </button>
    <span class="lbl" style:color={c('#1f2329', '#e8eaed')}>Dark mode</span>
  </div>
</RecipeFrame>

<style>
  .app { position: relative; width: 260px; padding: 18px; border-radius: 12px; display: grid; grid-template-columns: auto 1fr; gap: 14px 10px; align-items: center; font-family: var(--q-font); }
  .card { grid-column: 1 / -1; display: flex; flex-direction: column; gap: 6px; padding: 14px; border-radius: 10px; border: 1px solid; }
  .card b { font-size: 15px; }
  .card span { font-size: 12px; }
  .bar { height: 6px; border-radius: 3px; overflow: hidden; margin-top: 4px; }
  .bar i { display: block; width: 62%; height: 100%; border-radius: 3px; }
  .toggle { position: relative; width: 40px; height: 22px; border-radius: 11px; border: none; cursor: pointer; padding: 0; }
  .toggle i { position: absolute; left: 2px; top: 2px; width: 18px; height: 18px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.3); }
  .lbl { font-size: 13px; }
</style>
