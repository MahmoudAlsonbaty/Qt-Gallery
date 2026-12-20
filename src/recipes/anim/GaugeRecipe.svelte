<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import RecipeFrame from '../RecipeFrame.svelte';
  import { retarget, smoothedState, stepSmoothed, SMOOTHED_DEFAULTS } from '../../anim/smoothed';
  import '../../anim/anim.css';

  // A noisy reading (0…100) every 300 ms, and a needle that follows it at 60 units/s.
  let reading = $state(40);
  let needle = $state(40);
  let smooth = $state(true);
  const st = smoothedState(40);
  const params = { ...SMOOTHED_DEFAULTS, velocity: 60 };
  let raf = 0, last = 0, timer: ReturnType<typeof setInterval> | undefined;
  let base = 40;
  onMount(() => {
    timer = setInterval(() => {
      base = Math.max(15, Math.min(85, base + (Math.random() - 0.5) * 14));
      reading = Math.round(Math.max(0, Math.min(100, base + (Math.random() - 0.5) * 30)));
      retarget(st, reading, params);
    }, 300);
    last = performance.now();
    const tick = (now: number) => {
      stepSmoothed(st, Math.min(0.05, (now - last) / 1000));
      last = now;
      needle = smooth ? st.value : reading;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });
  onDestroy(() => {
    if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(raf);
    clearInterval(timer);
  });
  const ang = (v: number) => -120 + (v / 100) * 240;

  const code = `import QtQuick
import QtQuick.Controls

Item {
    width: 220; height: 180
    property real reading: 40           // updated by a sensor

    Timer {                             // a stand-in for the sensor
        interval: 300; running: true; repeat: true
        onTriggered: reading = Math.max(0, Math.min(100, reading + (Math.random() - 0.5) * 30))
    }

    Rectangle {
        id: needle
        width: 4; height: 70; radius: 2; color: "#41cd52"
        x: (parent.width - width) / 2; y: 100 - height
        transformOrigin: Item.Bottom
        rotation: -120 + reading / 100 * 240
        Behavior on rotation {
            SmoothedAnimation { velocity: 144 }   // degrees per second: 60 units/s × 2.4°
        }
    }
    Label {
        anchors.horizontalCenter: parent.horizontalCenter; y: 120
        text: Math.round(reading)
        font.pixelSize: 22
    }
}`;
</script>

<RecipeFrame title="A gauge that smooths a noisy sensor" {code}>
  <div class="wrap">
    <svg viewBox="0 0 160 110" width="180" height="124" role="img" aria-label="Gauge">
      <path d="M 26 98 A 60 60 0 1 1 134 98" class="arc" />
      <g style="transform: rotate({ang(needle)}deg); transform-origin: 80px 80px">
        <rect x="78" y="26" width="4" height="54" rx="2" fill="#41cd52" />
      </g>
      <g style="transform: rotate({ang(reading)}deg); transform-origin: 80px 80px">
        <circle cx="80" cy="16" r="3" fill="#f5b544" />
      </g>
      <circle cx="80" cy="80" r="5" class="hub" />
      <text x="80" y="106" class="val">{needle.toFixed(0)}</text>
    </svg>
    <span class="an-hint"><span style="color:#f5b544">●</span> raw reading · <span style="color:#41cd52">▮</span> needle</span>
    <button class="an-btn" class:sel={smooth} onclick={() => (smooth = !smooth)}>{smooth ? 'SmoothedAnimation on' : 'no animation'}</button>
  </div>
</RecipeFrame>

<style>
  .wrap { display: flex; flex-direction: column; align-items: center; gap: 8px; }
  .arc { fill: none; stroke: color-mix(in srgb, var(--q-text) 18%, transparent); stroke-width: 8; stroke-linecap: round; }
  .hub { fill: var(--q-window); stroke: #41cd52; stroke-width: 2; }
  .val { font: 600 14px var(--mono); fill: var(--q-text); text-anchor: middle; }
</style>
