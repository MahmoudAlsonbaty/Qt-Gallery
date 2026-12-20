<script lang="ts">
  import RecipeFrame from '../RecipeFrame.svelte';
  import { Animated } from '../../anim/tween.svelte';
  import '../../anim/anim.css';

  const width = new Animated(40, { duration: 250, easing: 'OutCubic' });
  let text = $state('');
  let input: HTMLInputElement;
  const open = (v: boolean) => width.set(v ? 220 : text ? 220 : 40);

  const code = `import QtQuick
import QtQuick.Controls

TextField {
    id: search
    placeholderText: activeFocus ? "Search…" : ""
    leftPadding: 36

    // Wide while focused or while it holds text, a round icon otherwise
    width: activeFocus || text.length > 0 ? 220 : 40
    Behavior on width { NumberAnimation { duration: 250; easing.type: Easing.OutCubic } }

    Label {
        text: "⌕"; font.pixelSize: 18   // or an Image with your icon
        x: 13; anchors.verticalCenter: parent.verticalCenter
    }
}`;
</script>

<RecipeFrame title="A search field that expands on focus" {code}>
  <div class="bar">
    <div class="field" style:width="{width.value}px">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
      <input bind:this={input} bind:value={text} placeholder={width.target > 40 ? 'Search…' : ''} onfocus={() => open(true)} onblur={() => open(false)} aria-label="Search" />
    </div>
    <span class="an-hint">Click the icon, then click elsewhere.</span>
  </div>
</RecipeFrame>

<style>
  .bar { display: flex; flex-direction: column; align-items: center; gap: 14px; min-width: 230px; }
  .field {
    position: relative; height: 40px; border-radius: 20px; overflow: hidden;
    border: 1.5px solid color-mix(in srgb, var(--q-text) 22%, transparent); color: var(--q-text-dim);
  }
  .field:focus-within { border-color: #41cd52; color: var(--q-text); }
  svg { position: absolute; left: 11px; top: 10.5px; pointer-events: none; }
  input { position: absolute; inset: 0; padding-left: 36px; border: none; background: none; outline: none; font: 14px var(--q-font); color: var(--q-text); cursor: pointer; }
  input:focus { cursor: text; }
</style>
