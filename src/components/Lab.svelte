<script lang="ts">
  import { onMount } from 'svelte';
  import { prefs, initPrefs, QT_STYLES } from '../lib/prefs.svelte';
  import { isAvailable, type LogLevel } from '../lib/runner';
  import { highlight } from '../lib/highlight';
  import RealQml from '../playground/RealQml.svelte';

  const EXAMPLES: Record<string, string> = {
    'Hello, Controls': `import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

Pane {
    ColumnLayout {
        anchors.centerIn: parent
        spacing: 12

        Label { text: "Hello from real Qt"; font.pixelSize: 22 }
        Slider { id: slider; from: 0; to: 100; value: 40 }
        ProgressBar { from: 0; to: 100; value: slider.value; Layout.fillWidth: true }
        Button {
            text: "Clicked " + count + " times"
            property int count: 0
            highlighted: true
            onClicked: { count++; console.log("count is", count) }
        }
    }
}`,
    'States & transitions': `import QtQuick
import QtQuick.Controls

Rectangle {
    color: "#101418"

    Rectangle {
        id: box
        width: 80; height: 80; radius: 16
        color: "#41cd52"
        x: 40; y: (parent.height - height) / 2

        states: State {
            name: "right"
            PropertyChanges { box.x: box.parent.width - box.width - 40; box.rotation: 180; box.color: "#5aa8ff" }
        }
        transitions: Transition {
            NumberAnimation { properties: "x,rotation"; duration: 600; easing.type: Easing.OutBack }
            ColorAnimation { duration: 600 }
        }
        TapHandler { onTapped: box.state = box.state === "right" ? "" : "right" }
    }

    Label { text: "Tap the square"; color: "white"; anchors.horizontalCenter: parent.horizontalCenter; y: 20 }
}`,
    'ListView + model': `import QtQuick
import QtQuick.Controls

ListView {
    id: view
    clip: true
    spacing: 2
    model: ListModel {
        ListElement { name: "Apple";  color: "#41cd52" }
        ListElement { name: "Banana"; color: "#f5b544" }
        ListElement { name: "Cherry"; color: "#ff6b81" }
    }
    delegate: ItemDelegate {
        required property string name
        required property color color
        required property int index
        width: ListView.view.width
        text: name
        icon.color: color
        highlighted: ListView.isCurrentItem
        onClicked: { view.currentIndex = index; console.log("picked", name) }
    }
    footer: Button {
        text: "Add"
        onClicked: view.model.append({ name: "Item " + view.count, color: "#5aa8ff" })
    }
}`,
    'Layouts': `import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

Pane {
    GridLayout {
        anchors.fill: parent
        columns: 2

        Label { text: "Name" }
        TextField { Layout.fillWidth: true; placeholderText: "Ada Lovelace" }
        Label { text: "Role" }
        ComboBox { Layout.fillWidth: true; model: ["Designer", "Developer", "Manager"] }
        Label { text: "Notify" }
        Switch { checked: true }
        Item { Layout.fillHeight: true; Layout.columnSpan: 2 }
        Button {
            text: "Save"
            highlighted: true
            Layout.columnSpan: 2
            Layout.alignment: Qt.AlignRight
            onClicked: console.log("saved")
        }
    }
}`,
  };

  let code = $state(EXAMPLES['Hello, Controls']);
  let running = $state(EXAMPLES['Hello, Controls']);
  let auto = $state(true);
  let ok = $state<boolean | null>(null);
  let logs: { id: number; level: LogLevel; text: string }[] = $state([]);
  let n = 0;
  let ta: HTMLTextAreaElement;
  let pre: HTMLPreElement;
  let timer: ReturnType<typeof setTimeout> | undefined;

  onMount(() => {
    initPrefs();
    isAvailable().then((v) => (ok = v));
    if (location.hash.length > 1) {
      try {
        code = running = decodeURIComponent(location.hash.slice(1));
      } catch {}
    }
  });

  const html = $derived(highlight(code) + '\n');

  function run() {
    running = code;
  }
  function edit() {
    if (!auto) return;
    clearTimeout(timer);
    timer = setTimeout(run, 600);
  }
  function key(e: KeyboardEvent) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      run();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const { selectionStart: a, selectionEnd: b } = ta;
      code = code.slice(0, a) + '    ' + code.slice(b);
      requestAnimationFrame(() => ta.setSelectionRange(a + 4, a + 4));
      edit();
    }
  }
  function sync() {
    pre.scrollTop = ta.scrollTop;
    pre.scrollLeft = ta.scrollLeft;
  }
  function pick(name: string) {
    code = running = EXAMPLES[name];
    history.replaceState(null, '', location.pathname);
  }
  function log(level: LogLevel, text: string) {
    logs.push({ id: n++, level, text });
    if (logs.length > 200) logs.splice(0, logs.length - 200);
  }
  async function share() {
    const link = location.origin + location.pathname + '#' + encodeURIComponent(code);
    history.replaceState(null, '', link);
    await navigator.clipboard.writeText(link);
    shared = true;
    setTimeout(() => (shared = false), 1500);
  }
  let shared = $state(false);
</script>

<div class="lab">
  <div class="bar">
    <select onchange={(e) => pick(e.currentTarget.value)} aria-label="Examples">
      <option disabled selected>Examples…</option>
      {#each Object.keys(EXAMPLES) as name}<option>{name}</option>{/each}
    </select>
    <div class="styles" role="radiogroup" aria-label="Style">
      {#each QT_STYLES as s}
        <button role="radio" aria-checked={prefs.style === s} class:sel={prefs.style === s} onclick={() => (prefs.style = s)}>{s}</button>
      {/each}
    </div>
    <label class="auto"><input type="checkbox" bind:checked={auto} /> Auto-run</label>
    <button class="ghost" onclick={share}>{shared ? 'Link copied' : 'Copy link'}</button>
    <button class="run" onclick={run}>Run <kbd>Ctrl ↵</kbd></button>
  </div>

  <div class="panes">
    <div class="editor">
      <pre bind:this={pre} aria-hidden="true">{@html html}</pre>
      <textarea
        bind:this={ta}
        bind:value={code}
        oninput={edit}
        onkeydown={key}
        onscroll={sync}
        spellcheck="false"
        autocapitalize="off"
        aria-label="QML source"
      ></textarea>
    </div>

    <div class="right">
      <div class="screen">
        {#if ok}
          <RealQml source={running} style={prefs.style} onlog={log} />
        {:else if ok === false}
          <div class="na">
            <b>The real-QML runner isn’t in this build.</b>
            <span>It’s built by CI and copied into <code>public/runner/</code> on deploy.</span>
          </div>
        {/if}
      </div>
      <div class="logs">
        <div class="logs-bar"><span>Output</span><button onclick={() => (logs = [])}>Clear</button></div>
        <div class="list">
          {#each logs as l (l.id)}
            <div class="line" data-level={l.level}><span>{l.level}</span>{l.text}</div>
          {:else}
            <div class="empty">console.log output, warnings and errors appear here.</div>
          {/each}
        </div>
      </div>
    </div>
  </div>
</div>

<style>
  .lab { display: flex; flex-direction: column; gap: 12px; }
  .bar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  select, .ghost, .run {
    height: 34px; font: 500 13px var(--font); color: var(--text); cursor: pointer;
    background: var(--panel-2); border: 1px solid var(--line-2); border-radius: 9px; padding: 0 12px;
  }
  .run { margin-left: auto; background: var(--accent); color: #06120a; border-color: var(--accent); font-weight: 600; display: inline-flex; align-items: center; gap: 8px; }
  .run kbd { background: rgba(0,0,0,.15); border-color: rgba(0,0,0,.2); color: #06120a; }
  .styles { display: flex; padding: 3px; gap: 2px; background: rgba(0,0,0,.3); border: 1px solid var(--line); border-radius: 10px; }
  .styles button { font: 500 12.5px var(--font); color: var(--text-2); background: none; border: none; cursor: pointer; padding: 5px 11px; border-radius: 7px; }
  .styles button.sel { color: var(--text); background: var(--panel-2); }
  .auto { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--text-2); }

  .panes { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; height: calc(100vh - 230px); min-height: 520px; }
  .editor { position: relative; border-radius: var(--radius); border: 1px solid var(--line); background: #0a0e13; overflow: hidden; }
  .editor pre, .editor textarea {
    position: absolute; inset: 0; margin: 0; padding: 18px 20px; border: none;
    font: 13.5px/1.7 var(--mono); white-space: pre; overflow: auto; tab-size: 4;
  }
  .editor pre { color: #dbd7ca; pointer-events: none; overflow: hidden; }
  .editor textarea { background: transparent; color: transparent; caret-color: var(--accent); resize: none; outline: none; }
  .editor textarea::selection { background: rgba(65,205,82,.3); color: transparent; }

  .right { display: grid; grid-template-rows: minmax(0, 1fr) 180px; gap: 12px; min-height: 0; }
  .screen { position: relative; border-radius: var(--radius); border: 1px solid var(--line); background: #1b1d21; overflow: hidden; }
  .na { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; gap: 6px; color: var(--text-2); font-size: 13px; padding: 20px; }
  .na b { color: var(--text); }
  .logs { display: flex; flex-direction: column; border-radius: var(--radius); border: 1px solid var(--line); background: var(--panel); min-height: 0; }
  .logs-bar { display: flex; justify-content: space-between; align-items: center; padding: 8px 14px; border-bottom: 1px solid var(--line); font-size: 12px; font-weight: 600; }
  .logs-bar button { font: 500 11.5px var(--font); color: var(--text-2); background: none; border: 1px solid var(--line-2); border-radius: 6px; padding: 2px 8px; cursor: pointer; }
  .list { flex: 1; overflow: auto; padding: 6px 0; font: 12.5px/1.6 var(--mono); }
  .line { display: flex; gap: 10px; padding: 1px 14px; white-space: pre-wrap; word-break: break-word; }
  .line span { flex: none; width: 56px; color: var(--text-3); }
  .line[data-level='warning'] { color: var(--amber); }
  .line[data-level='error'], .line[data-level='fatal'] { color: #ffb4b4; }
  .empty { padding: 6px 14px; color: var(--text-3); font-family: var(--font); }
  @media (max-width: 1000px) { .panes { grid-template-columns: 1fr; height: auto; } .editor { height: 420px; } .right { grid-template-rows: 420px 180px; } }
</style>
