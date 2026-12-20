<script lang="ts">
  import { onDestroy } from 'svelte';
  import RecipeFrame from '../RecipeFrame.svelte';
  import '../../anim/anim.css';

  let busy = $state(false);
  let angle = $state(0);
  let raf = 0, t0 = 0, timer: ReturnType<typeof setTimeout> | undefined;
  const caf = (id: number) => {
    if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(id);
  };
  onDestroy(() => {
    caf(raf);
    clearTimeout(timer);
  });
  function refresh() {
    if (busy) return;
    busy = true;
    t0 = performance.now();
    const tick = (now: number) => {
      angle = (((now - t0) % 900) / 900) * 360; // from 0 to 360, Linear, loops forever
      if (busy) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    // A fake network request.
    timer = setTimeout(() => {
      busy = false;
      angle = 0; // onStopped snaps it back upright
    }, 2200);
  }

  const code = `import QtQuick
import QtQuick.Controls

Item {
    width: 200; height: 120
    property bool busy: false

    RoundButton {
        id: button
        anchors.centerIn: parent
        width: 56; height: 56
        text: "⟳"; font.pixelSize: 24
        enabled: !busy
        onClicked: { busy = true; fakeRequest.start() }

        RotationAnimation on rotation {
            from: 0; to: 360
            duration: 900
            loops: Animation.Infinite
            running: busy
            // stop() leaves the icon at an odd angle; snap it back when done.
            onStopped: button.rotation = 0
        }
    }

    Timer { id: fakeRequest; interval: 2200; onTriggered: busy = false }
}`;
</script>

<RecipeFrame title="A refresh button that spins while loading" {code}>
  <div class="wrap">
    <button class="rb" onclick={refresh} disabled={busy} style="transform:rotate({angle}deg)" aria-label="Refresh">⟳</button>
    <span class="an-hint">{busy ? 'loading…' : 'press to refresh'}</span>
  </div>
</RecipeFrame>

<style>
  .wrap { display: flex; flex-direction: column; align-items: center; gap: 12px; }
  .rb {
    width: 56px; height: 56px; border-radius: 50%; border: 0; cursor: pointer; font-size: 24px; line-height: 1;
    background: #41cd52; color: #07130a; box-shadow: 0 6px 16px -6px rgba(47, 168, 62, 0.8);
  }
  .rb:disabled { cursor: progress; opacity: 0.85; }
</style>
