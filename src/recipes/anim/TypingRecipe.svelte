<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import RecipeFrame from '../RecipeFrame.svelte';
  import { easing } from '../../anim/easing';
  import '../../anim/anim.css';

  // Each dot: SequentialAnimation { PauseAnimation { i × stagger }; up 250; down 250; PauseAnimation { rest } }
  // so every loop lasts the same 1000 ms and the dots stay in step.
  let stagger = $state(150);
  const UP = 250, LOOP = 1000;
  const fn = easing('InOutQuad');
  let t = $state(0);
  let raf = 0;
  onMount(() => {
    const t0 = performance.now();
    const tick = (now: number) => {
      t = (now - t0) % LOOP;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });
  onDestroy(() => {
    if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(raf);
  });
  const lift = (i: number) => {
    const local = t - i * stagger;
    if (local < 0 || local > 2 * UP) return 0;
    return local < UP ? fn(local / UP) : 1 - fn((local - UP) / UP);
  };

  const code = $derived(`import QtQuick

Rectangle {
    width: 90; height: 44; radius: 22
    color: "#2a2f3a"

    Row {
        anchors.centerIn: parent
        spacing: 7
        Repeater {
            model: 3
            Rectangle {
                id: dot
                width: 9; height: 9; radius: 4.5
                color: "#c8ccd4"

                SequentialAnimation on y {
                    loops: Animation.Infinite
                    PauseAnimation { duration: index * ${stagger} }        // stagger
                    NumberAnimation { from: 0; to: -7; duration: ${UP}; easing.type: Easing.InOutQuad }
                    NumberAnimation { from: -7; to: 0; duration: ${UP}; easing.type: Easing.InOutQuad }
                    PauseAnimation { duration: ${LOOP - 2 * UP} - index * ${stagger} }  // rest, so every loop is ${LOOP} ms
                }
            }
        }
    }
}`);
</script>

<RecipeFrame title="A typing indicator" {code}>
  <div class="wrap">
    <div class="bubble">
      {#each [0, 1, 2] as i}<span class="dot" style="transform:translateY({-7 * lift(i)}px)"></span>{/each}
    </div>
    <div class="row">
      <span class="an-hint">stagger</span>
      {#each [0, 80, 150, 250] as s}
        <button class="an-btn" class:sel={stagger === s} onclick={() => (stagger = s)}>{s}</button>
      {/each}
    </div>
  </div>
</RecipeFrame>

<style>
  .wrap { display: flex; flex-direction: column; align-items: center; gap: 14px; }
  .bubble { display: flex; gap: 7px; align-items: center; justify-content: center; width: 90px; height: 44px; border-radius: 22px; background: #2a2f3a; }
  .dot { width: 9px; height: 9px; border-radius: 50%; background: #c8ccd4; }
  .row { display: flex; gap: 6px; align-items: center; }
</style>
