<script lang="ts">
  import RecipeFrame from '../RecipeFrame.svelte';
  import { lerpColor } from '../../anim/easing';
  import { run } from '../../anim/tween.svelte';
  import '../../anim/anim.css';

  const rows = $state([
    { sym: 'QTCO', price: 142.3, flash: 0, up: true },
    { sym: 'QUIK', price: 58.12, flash: 0, up: true },
    { sym: 'QMLX', price: 9.87, flash: 0, up: false },
    { sym: 'WASM', price: 311.4, flash: 0, up: true },
  ]);
  const ctrls = rows.map(() => undefined as AbortController | undefined);

  async function tick(i: number) {
    const r = rows[i];
    const delta = (Math.random() - 0.45) * r.price * 0.03;
    r.up = delta >= 0;
    r.price = Math.max(0.5, r.price + delta);
    ctrls[i]?.abort();
    const c = (ctrls[i] = new AbortController());
    // flash in fast, fade out slow
    await run({ duration: 80 }, (e) => (r.flash = e), c.signal);
    if (!c.signal.aborted) await run({ duration: 900, easing: 'OutQuad' }, (e) => (r.flash = 1 - e), c.signal);
  }

  $effect(() => {
    const id = setInterval(() => tick(Math.floor(Math.random() * rows.length)), 700);
    return () => clearInterval(id);
  });

  const bg = (r: (typeof rows)[number]) => lerpColor(r.up ? '#0041cd52' : '#00ff4d5e', r.up ? '#6641cd52' : '#66ff4d5e', r.flash);

  const code = `import QtQuick
import QtQuick.Controls

ListView {
    id: view
    width: 240; height: 140
    model: ListModel {
        ListElement { symbol: "QTCO"; price: 142.30 }
        ListElement { symbol: "QUIK"; price: 58.12 }
        ListElement { symbol: "QMLX"; price: 9.87 }
        ListElement { symbol: "WASM"; price: 311.40 }
    }

    delegate: Rectangle {
        id: row
        required property string symbol
        required property real price
        property real last: price
        property bool up: true
        width: ListView.view.width; height: 32
        color: "transparent"

        onPriceChanged: { up = price >= last; last = price; flash.restart() }

        SequentialAnimation {
            id: flash
            ColorAnimation {
                target: row; property: "color"
                to: row.up ? "#6641cd52" : "#66ff4d5e"
                duration: 80
            }
            ColorAnimation {
                target: row; property: "color"
                // the same hue with zero alpha, not "transparent"
                to: row.up ? "#0041cd52" : "#00ff4d5e"
                duration: 900
                easing.type: Easing.OutQuad
            }
        }

        Label { text: row.symbol; anchors.left: parent.left; anchors.leftMargin: 10; anchors.verticalCenter: parent.verticalCenter }
        Label {
            text: row.price.toFixed(2)
            color: row.up ? "#41cd52" : "#ff4d5e"
            anchors.right: parent.right; anchors.rightMargin: 10; anchors.verticalCenter: parent.verticalCenter
        }
    }

    // Fake market data: change a random price every 700 ms
    Timer {
        interval: 700; running: true; repeat: true
        onTriggered: {
            const i = Math.floor(Math.random() * view.count)
            const p = view.model.get(i).price
            view.model.setProperty(i, "price", Math.max(0.5, p + (Math.random() - 0.45) * p * 0.03))
        }
    }
}`;
</script>

<RecipeFrame title="Flash a row when its price changes" {code}>
  <div class="table">
    {#each rows as r, i}
      <button class="row" style:background={bg(r)} onclick={() => tick(i)} title="Click to change the price">
        <span>{r.sym}</span>
        <b class:down={!r.up}>{r.up ? '▲' : '▼'} {r.price.toFixed(2)}</b>
      </button>
    {/each}
    <p class="an-hint">Prices tick by themselves. Click a row to force a change.</p>
  </div>
</RecipeFrame>

<style>
  .table { display: flex; flex-direction: column; gap: 2px; width: 230px; }
  .row {
    display: flex; justify-content: space-between; padding: 7px 10px; border: none; border-radius: 6px; cursor: pointer;
    font: 13px var(--q-font); color: var(--q-text); text-align: left;
  }
  .row b { font: 600 12.5px var(--mono); color: #2fa83e; font-variant-numeric: tabular-nums; }
  .row b.down { color: #e5394a; }
  p { margin: 8px 0 0; }
</style>
