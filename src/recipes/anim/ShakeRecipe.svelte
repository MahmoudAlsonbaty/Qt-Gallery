<script lang="ts">
  import RecipeFrame from '../RecipeFrame.svelte';
  import { run } from '../../anim/tween.svelte';
  import { lerp } from '../../anim/easing';
  import '../../anim/anim.css';

  let dx = $state(0);
  let pw = $state('');
  let error = $state(false);
  let ok = $state(false);
  let ctrl: AbortController | undefined;

  async function shake() {
    ctrl?.abort();
    const c = (ctrl = new AbortController());
    const seq = [-12, 10, -6, 3, 0]; // shrinking amplitude
    let from = 0;
    for (const to of seq) {
      const f = from;
      await run({ duration: 60, easing: 'InOutQuad' }, (e) => (dx = lerp(f, to, e)), c.signal);
      if (c.signal.aborted) return;
      from = to;
    }
  }
  function submit(e: Event) {
    e.preventDefault();
    ok = pw === 'qt';
    error = !ok;
    if (error) shake();
  }

  const code = `import QtQuick
import QtQuick.Controls

Column {
    spacing: 10

    TextField {
        id: password
        width: 240
        echoMode: TextInput.Password
        placeholderText: "Password"

        // Shake around the current x, then return exactly to it
        transform: Translate { id: offset }

        SequentialAnimation {
            id: shake
            NumberAnimation { target: offset; property: "x"; to: -12; duration: 60; easing.type: Easing.InOutQuad }
            NumberAnimation { target: offset; property: "x"; to:  10; duration: 60; easing.type: Easing.InOutQuad }
            NumberAnimation { target: offset; property: "x"; to:  -6; duration: 60; easing.type: Easing.InOutQuad }
            NumberAnimation { target: offset; property: "x"; to:   3; duration: 60; easing.type: Easing.InOutQuad }
            NumberAnimation { target: offset; property: "x"; to:   0; duration: 60; easing.type: Easing.InOutQuad }
        }
    }

    Button {
        text: "Sign in"
        onClicked: if (password.text !== "qt") shake.restart()   // your real check here
    }
}`;
</script>

<RecipeFrame title="Shake on a wrong password" {code}>
  <form class="login" onsubmit={submit}>
    <input
      type="password"
      placeholder="Password (try anything; 'qt' works)"
      bind:value={pw}
      class:error
      class:ok
      oninput={() => (error = ok = false)}
      style:transform="translateX({dx}px)"
      aria-label="Password"
    />
    <button class="an-btn go" type="submit">Sign in</button>
    <span class="msg" class:error class:ok>{error ? 'Wrong password' : ok ? 'Welcome back!' : ' '}</span>
  </form>
</RecipeFrame>

<style>
  .login { display: flex; flex-direction: column; gap: 10px; align-items: center; width: 240px; }
  input {
    width: 100%; height: 38px; padding: 0 12px; border-radius: 8px; font: 13px var(--q-font); color: var(--q-text);
    background: transparent; border: 1.5px solid color-mix(in srgb, var(--q-text) 25%, transparent); outline: none;
  }
  input:focus { border-color: #41cd52; }
  input.error { border-color: #ff4d5e; }
  .msg { font: 12px var(--q-font); min-height: 16px; color: var(--q-text-dim); }
  .msg.error { color: #ff4d5e; }
  .msg.ok { color: #2fa83e; }
</style>
