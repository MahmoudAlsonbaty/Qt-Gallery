<script lang="ts">
  import RecipeFrame from '../RecipeFrame.svelte';
  import { Animated } from '../../anim/tween.svelte';
  import '../../anim/anim.css';

  const ITEMS = [
    { q: 'Can I cancel any time?', a: 'Yes. Your plan stays active until the end of the billing period, then it simply stops.' },
    { q: 'Do you offer refunds?', a: 'Within 14 days of purchase, no questions asked.' },
  ];
  const H = 58; // the answer's implicit height
  const anims = ITEMS.map(() => ({ h: new Animated(0, { duration: 250, easing: 'InOutQuad' }), r: new Animated(0, { duration: 250, easing: 'InOutQuad' }) }));
  let open = $state(ITEMS.map(() => false));
  function toggle(i: number) {
    open[i] = !open[i];
    anims[i].h.set(open[i] ? H : 0);
    anims[i].r.set(open[i] ? 180 : 0);
  }

  const code = `import QtQuick
import QtQuick.Controls

Column {
    width: 320
    spacing: 6

    component FaqItem: Rectangle {
        id: item
        property alias question: q.text
        property alias answer: a.text
        property bool open: false
        width: parent.width
        height: header.height + body.height
        radius: 8; clip: true
        color: palette.base; border.color: palette.mid

        Item {
            id: header
            width: parent.width; height: 40
            Label { id: q; x: 12; anchors.verticalCenter: parent.verticalCenter; font.bold: true }
            Label {
                id: chevron
                text: "⌄"
                anchors.right: parent.right; anchors.rightMargin: 12
                anchors.verticalCenter: parent.verticalCenter
            }
            TapHandler { onTapped: item.toggle() }
        }
        Item {
            id: body
            y: header.height
            width: parent.width; height: 0
            Label { id: a; x: 12; width: parent.width - 24; wrapMode: Text.Wrap }
        }

        function toggle() {
            open = !open
            anim.restart()
        }
        ParallelAnimation {
            id: anim
            PropertyAnimation {
                target: body; property: "height"
                to: item.open ? a.implicitHeight + 12 : 0
                duration: 250; easing.type: Easing.InOutQuad
            }
            RotationAnimation {
                target: chevron
                to: item.open ? 180 : 0
                duration: 250; easing.type: Easing.InOutQuad
            }
        }
    }

    FaqItem { question: "Can I cancel any time?"; answer: "Yes. Your plan stays active until the end of the billing period." }
    FaqItem { question: "Do you offer refunds?"; answer: "Within 14 days of purchase, no questions asked." }
}`;
</script>

<RecipeFrame title="An accordion" {code}>
  <div class="faq">
    {#each ITEMS as it, i}
      <div class="item">
        <button class="head" onclick={() => toggle(i)}>
          <b>{it.q}</b><span class="chev" style="transform:rotate({anims[i].r.value}deg)">⌄</span>
        </button>
        <div class="body" style="height:{anims[i].h.value}px"><p>{it.a}</p></div>
      </div>
    {/each}
    <span class="an-hint">height: PropertyAnimation · chevron: RotationAnimation</span>
  </div>
</RecipeFrame>

<style>
  .faq { display: flex; flex-direction: column; gap: 6px; width: 260px; }
  .item { border-radius: 8px; overflow: hidden; border: 1px solid color-mix(in srgb, var(--q-text) 15%, transparent); background: color-mix(in srgb, var(--q-text) 4%, transparent); }
  .head { all: unset; box-sizing: border-box; width: 100%; height: 40px; padding: 0 12px; display: flex; align-items: center; justify-content: space-between; cursor: pointer; font: 13px var(--q-font); color: var(--q-text); }
  .chev { display: inline-block; line-height: 1; }
  .body { overflow: hidden; }
  .body p { margin: 0; padding: 0 12px 12px; font: 12.5px/1.45 var(--q-font); color: var(--q-text-dim); }
</style>
