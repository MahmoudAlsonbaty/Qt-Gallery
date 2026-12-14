<script lang="ts">
  import RecipeFrame from './RecipeFrame.svelte';
  import Slider from '../replicas/Slider.svelte';

  let values = $state({ from: 0, to: 100, value: 40, stepSize: 1, snapMode: 'SnapAlways', orientation: 'Horizontal', live: true });

  const code = `import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

RowLayout {
    spacing: 16

    Slider {
        id: slider
        from: 0; to: 100; stepSize: 1
        value: spin.value          // follows the SpinBox…
    }
    SpinBox {
        id: spin
        from: 0; to: 100
        value: slider.value        // …and the SpinBox follows the Slider
        editable: true
    }
}`;

  const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n)));
</script>

<RecipeFrame title="Slider ↔ SpinBox bound to one value" {code}>
  <div class="row">
    <Slider bind:values length={200} />
    <div class="spin">
      <button aria-label="Decrease" onclick={() => (values.value = clamp(values.value - 1))}>−</button>
      <input
        aria-label="Value"
        value={values.value}
        onchange={(e) => (values.value = clamp(Number(e.currentTarget.value) || 0))}
      />
      <button aria-label="Increase" onclick={() => (values.value = clamp(values.value + 1))}>+</button>
    </div>
  </div>
</RecipeFrame>

<style>
  .row { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; justify-content: center; }
  .spin {
    display: flex; align-items: stretch; height: 40px;
    border: 1px solid color-mix(in srgb, var(--q-text) 22%, transparent);
    border-radius: min(var(--q-radius), 8px);
    overflow: hidden;
  }
  .spin input {
    width: 54px; border: none; text-align: center; font: 14px var(--q-font);
    background: transparent; color: var(--q-text);
  }
  .spin input:focus { outline: none; }
  .spin button {
    width: 36px; border: none; cursor: pointer; font-size: 18px;
    background: color-mix(in srgb, var(--q-text) 7%, transparent); color: var(--q-text);
  }
  .spin button:hover { background: color-mix(in srgb, var(--q-text) 14%, transparent); }
</style>
