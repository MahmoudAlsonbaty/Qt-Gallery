<script lang="ts">
  import RecipeFrame from '../RecipeFrame.svelte';
  import { run } from '../../anim/tween.svelte';
  import '../../anim/anim.css';

  const stats = [
    { label: 'Active users', to: 12840, fmt: (n: number) => Math.round(n).toLocaleString('en-US') },
    { label: 'Revenue', to: 98.6, fmt: (n: number) => '$' + n.toFixed(1) + 'k' },
    { label: 'Uptime', to: 99.98, fmt: (n: number) => n.toFixed(2) + '%' },
  ];
  let shown = $state(stats.map(() => 0));
  let ctrl: AbortController | undefined;

  function play() {
    ctrl?.abort();
    ctrl = new AbortController();
    stats.forEach((s, i) => {
      shown[i] = 0;
      run({ duration: 1400, easing: 'OutExpo' }, (e) => (shown[i] = s.to * e), ctrl!.signal);
    });
  }
  $effect(() => {
    play();
    return () => ctrl?.abort();
  });

  const code = `import QtQuick
import QtQuick.Controls

Frame {
    id: card
    property real shown: 0          // the animated number
    property real target: 12840     // the real value, e.g. from a model

    Column {
        Label { text: "Active users"; opacity: 0.6 }
        Label {
            // A binding: re-evaluated on every frame of the animation
            text: Math.round(card.shown).toLocaleString(Qt.locale(), "f", 0)
            font.pixelSize: 32; font.bold: true
        }
    }

    NumberAnimation on shown {
        id: countUp
        from: 0
        to: card.target
        duration: 1400
        easing.type: Easing.OutExpo
    }
    // New data arrived? Animate from the old figure to the new one:
    onTargetChanged: { countUp.from = shown; countUp.restart() }
}`;
</script>

<RecipeFrame title="Dashboard numbers that count up" {code}>
  <div class="wrap">
    <div class="cards">
      {#each stats as s, i}
        <div class="card"><span>{s.label}</span><b>{s.fmt(shown[i])}</b></div>
      {/each}
    </div>
    <button class="an-btn go" onclick={play}>Replay</button>
  </div>
</RecipeFrame>

<style>
  .wrap { display: flex; flex-direction: column; align-items: center; gap: 16px; }
  .cards { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }
  .card {
    display: flex; flex-direction: column; gap: 2px; min-width: 100px; padding: 12px 14px; border-radius: 10px;
    border: 1px solid color-mix(in srgb, var(--q-text) 14%, transparent); color: var(--q-text); font-family: var(--q-font);
  }
  .card span { font-size: 11.5px; color: var(--q-text-dim); }
  .card b { font-size: 22px; font-variant-numeric: tabular-nums; }
</style>
