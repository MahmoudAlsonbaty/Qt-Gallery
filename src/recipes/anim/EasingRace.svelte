<script lang="ts">
  import RecipeFrame from '../RecipeFrame.svelte';
  import { easing } from '../../anim/easing';
  import { run } from '../../anim/tween.svelte';
  import '../../anim/anim.css';

  const lanes = ['Linear', 'InOutQuad', 'OutCubic', 'InCubic', 'OutBack', 'OutElastic', 'OutBounce'];
  const fns = lanes.map((l) => easing(l));
  let t = $state(0);
  let duration = $state(1200);
  let ctrl: AbortController | undefined;

  function race() {
    ctrl?.abort();
    ctrl = new AbortController();
    t = 0;
    run({ duration }, (_e, raw) => (t = raw), ctrl.signal);
  }

  const code = `import QtQuick

Column {
    spacing: 6
    Repeater {
        model: [Easing.Linear, Easing.InOutQuad, Easing.OutCubic,
                Easing.InCubic, Easing.OutBack, Easing.OutElastic,
                Easing.OutBounce]

        Rectangle {
            id: dot
            required property int modelData
            width: 18; height: 18; radius: 9
            color: "#41cd52"

            NumberAnimation on x {
                id: move
                from: 0; to: 220
                duration: ${duration}
                easing.type: dot.modelData
            }
            // Call move.restart() on every dot to race again
        }
    }
}`;
</script>

<RecipeFrame title="Seven easing curves, one race" {code}>
  <div class="race">
    {#each lanes as lane, i}
      <div class="lane">
        <span class="name">{lane}</span>
        <div class="track"><i style:left="calc({fns[i](t) * 100}% - {fns[i](t) * 18}px)"></i></div>
      </div>
    {/each}
    <div class="ctl">
      <button class="an-btn go" onclick={race}>Race</button>
      <label>duration
        <select bind:value={duration}>
          <option value={600}>600 ms</option><option value={1200}>1200 ms</option><option value={3000}>3000 ms</option>
        </select>
      </label>
    </div>
  </div>
</RecipeFrame>

<style>
  .race { display: flex; flex-direction: column; gap: 7px; width: 100%; max-width: 330px; font: 12px var(--q-font); color: var(--q-text); }
  .lane { display: grid; grid-template-columns: 78px 1fr; align-items: center; gap: 8px; }
  .name { font: 11px var(--mono); color: var(--q-text-dim); text-align: right; }
  .track { position: relative; height: 18px; border-radius: 9px; background: color-mix(in srgb, var(--q-text) 7%, transparent); }
  .track i { position: absolute; top: 0; width: 18px; height: 18px; border-radius: 50%; background: #41cd52; box-shadow: 0 0 10px rgba(65,205,82,.5); }
  .ctl { display: flex; gap: 12px; align-items: center; justify-content: center; margin-top: 8px; }
  label { font-size: 12px; color: var(--q-text-dim); display: flex; gap: 6px; align-items: center; }
  select { font: 12px var(--mono); color: var(--q-text); background: transparent; border: 1px solid color-mix(in srgb, var(--q-text) 20%, transparent); border-radius: 6px; padding: 2px 4px; }
  select option { background: #12161c; color: #e6e6e6; }
</style>
