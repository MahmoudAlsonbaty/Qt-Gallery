<script lang="ts">
  import RecipeFrame from '../RecipeFrame.svelte';
  import { Animated } from '../../anim/tween.svelte';
  import { lerpColor } from '../../anim/easing';
  import '../../anim/anim.css';

  let on = $state(false);
  const knob = new Animated(0, { duration: 300, easing: 'OutBack', overshoot: 2.5 });
  const tint = new Animated(0, { duration: 200 });
  function toggle() {
    on = !on;
    knob.set(on ? 1 : 0);
    tint.set(on ? 1 : 0);
  }

  const code = `import QtQuick
import QtQuick.Controls.Basic   // native styles (Windows, macOS) can't be customized

Switch {
    id: control

    indicator: Rectangle {
        implicitWidth: 56; implicitHeight: 30
        radius: 15
        y: (control.height - height) / 2
        color: control.checked ? "#41cd52" : "#c4c7cc"
        Behavior on color { ColorAnimation { duration: 200 } }

        Rectangle {
            width: 24; height: 24; radius: 12
            y: 3
            x: control.checked ? parent.width - width - 3 : 3
            Behavior on x {
                NumberAnimation {
                    duration: 300
                    easing.type: Easing.OutBack
                    easing.overshoot: 2.5
                }
            }
        }
    }
}`;
</script>

<RecipeFrame title="A bouncy custom Switch" {code}>
  <div class="wrap">
    <button class="sw" onclick={toggle} style:background={lerpColor('#c4c7cc', '#41cd52', tint.value)} role="switch" aria-checked={on} aria-label="Toggle">
      <i style:transform="translateX({knob.value * 26}px)"></i>
    </button>
    <span>{on ? 'checked' : 'unchecked'}</span>
  </div>
</RecipeFrame>

<style>
  .wrap { display: flex; align-items: center; gap: 14px; font: 13px var(--mono); color: var(--q-text-dim); }
  .sw { position: relative; width: 56px; height: 30px; border-radius: 15px; border: none; cursor: pointer; padding: 0; }
  .sw i { position: absolute; left: 3px; top: 3px; width: 24px; height: 24px; border-radius: 50%; background: #fff; box-shadow: 0 1px 4px rgba(0,0,0,.3); }
</style>
