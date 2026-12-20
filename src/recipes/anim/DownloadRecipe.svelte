<script lang="ts">
  import RecipeFrame from '../RecipeFrame.svelte';
  import { run } from '../../anim/tween.svelte';
  import { lerp, lerpColor } from '../../anim/easing';
  import '../../anim/anim.css';

  type S = '' | 'downloading' | 'done' | 'failed';
  const look: Record<S, { w: number; color: string; label: number; ring: number; check: number }> = {
    '': { w: 160, color: '#2f7cf6', label: 1, ring: 0, check: 0 },
    downloading: { w: 44, color: '#2a2f3a', label: 0, ring: 1, check: 0 },
    done: { w: 44, color: '#2fa83e', label: 0, ring: 0, check: 1 },
    failed: { w: 160, color: '#e5394a', label: 1, ring: 0, check: 0 },
  };
  let state: S = $state('');
  let p = $state({ ...look[''] });
  let progress = $state(0);
  let ctrl: AbortController | undefined;
  let job: AbortController | undefined;

  function go(to: S) {
    ctrl?.abort();
    const c = (ctrl = new AbortController());
    const a = { ...p };
    const b = look[to];
    state = to;
    run({ duration: 300, easing: 'InOutCubic' }, (e) => {
      p = { w: lerp(a.w, b.w, e), color: lerpColor(a.color, b.color, e), label: lerp(a.label, b.label, e), ring: lerp(a.ring, b.ring, e), check: lerp(a.check, b.check, e) };
    }, c.signal);
  }

  async function click() {
    if (state === 'downloading') return;
    if (state === 'done') return go('');
    job?.abort();
    const j = (job = new AbortController());
    progress = 0;
    go('downloading');
    const fail = Math.random() < 0.25;
    await run({ duration: 1800, easing: 'InOutQuad' }, (e) => (progress = fail ? Math.min(e, 0.6) : e), j.signal);
    if (j.signal.aborted) return;
    go(fail ? 'failed' : 'done');
  }

  const label = $derived(state === 'failed' ? 'Retry download' : 'Download');
  const C = 2 * Math.PI * 16;

  const code = `import QtQuick
import QtQuick.Controls

AbstractButton {
    id: button
    implicitWidth: 160; implicitHeight: 44

    background: Rectangle { id: bg; radius: 22; color: "#2f7cf6" }
    contentItem: Label { id: label; text: "Download"; color: "white"; horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter }
    BusyIndicator { id: ring; anchors.centerIn: parent; width: 36; height: 36; opacity: 0; running: opacity > 0 }
    Label { id: check; anchors.centerIn: parent; text: "✓"; color: "white"; opacity: 0 }

    states: [
        State { name: "downloading"
            PropertyChanges { button.implicitWidth: 44; bg.color: "#2a2f3a"; label.opacity: 0; ring.opacity: 1 } },
        State { name: "done"
            PropertyChanges { button.implicitWidth: 44; bg.color: "#2fa83e"; label.opacity: 0; check.opacity: 1 } },
        State { name: "failed"
            PropertyChanges { bg.color: "#e5394a"; label.text: "Retry download" } }
    ]

    // One transition for every change, in every direction
    transitions: Transition {
        NumberAnimation { properties: "implicitWidth,opacity"; duration: 300; easing.type: Easing.InOutCubic }
        ColorAnimation { duration: 300 }
    }

    onClicked: if (state === "done") state = ""; else if (state !== "downloading") startDownload()

    // Stand-in for a real download: 1.8 s, and one in four fails
    function startDownload() { state = "downloading"; fakeDownload.start() }
    Timer { id: fakeDownload; interval: 1800; onTriggered: button.state = Math.random() < 0.25 ? "failed" : "done" }
}`;
</script>

<RecipeFrame title="A download button made of four states" {code}>
  <div class="wrap">
    <button class="dl" style:width="{p.w}px" style:background={p.color} onclick={click} aria-label={label}>
      <span class="lbl" style:opacity={p.label}>{label}</span>
      <svg class="ring" style:opacity={p.ring} viewBox="0 0 40 40" width="40" height="40">
        <circle cx="20" cy="20" r="16" fill="none" stroke="rgba(255,255,255,.2)" stroke-width="3" />
        <circle cx="20" cy="20" r="16" fill="none" stroke="#41cd52" stroke-width="3" stroke-linecap="round" stroke-dasharray="{progress * C} {C}" transform="rotate(-90 20 20)" />
      </svg>
      <span class="check" style:opacity={p.check} style:transform="scale({0.5 + 0.5 * p.check})">✓</span>
    </button>
    <code class="st">state: "{state}"</code>
    <span class="an-hint">One in four downloads fails, to show the "failed" state.</span>
  </div>
</RecipeFrame>

<style>
  .wrap { display: flex; flex-direction: column; align-items: center; gap: 12px; }
  .dl { position: relative; height: 44px; border-radius: 22px; border: none; cursor: pointer; overflow: hidden; color: #fff; font: 600 13.5px var(--q-font); }
  .dl > * { position: absolute; left: 50%; top: 50%; translate: -50% -50%; white-space: nowrap; pointer-events: none; }
  .check { font-size: 18px; font-weight: 700; }
  .st { font: 12px var(--mono); color: var(--q-text-dim); }
</style>
