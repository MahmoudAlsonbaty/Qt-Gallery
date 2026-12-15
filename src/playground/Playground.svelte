<script lang="ts">
  import { onMount } from 'svelte';
  import type { ComponentDef, Values } from '../lib/types';
  import { snippet, fullExample, imports } from '../lib/qml';
  import { isAvailable, asDocument, type LogLevel } from '../lib/runner';
  import { url } from '../lib/url';
  import RealQml from './RealQml.svelte';
  import { prefs, initPrefs, QT_STYLES } from '../lib/prefs.svelte';
  import { replicas } from '../replicas';
  import PropControl from './PropControl.svelte';
  import CodeView from './CodeView.svelte';
  import SignalConsole, { type LogEntry } from './SignalConsole.svelte';

  let { def }: { def: ComponentDef } = $props();

  const initialValues = () => Object.fromEntries(def.props.map((p) => [p.name, p.default])) as Values;
  let values: Values = $state(initialValues());
  let logs: LogEntry[] = $state([]);
  let tab: 'snippet' | 'full' = $state('snippet');
  let nextId = 0;

  const Replica = replicas[def.replica];
  const code = $derived(tab === 'snippet' ? snippet(def, values) : fullExample(def, values));
  const changedCount = $derived(
    def.props.filter((p) => !p.virtual && p.qt !== undefined && String(p.qt) !== String(values[p.name])).length,
  );

  let real = $state(false);
  let runnerOk = $state(false);
  // A component that can't be a root item (a ToolTip, a Popup) supplies an `example` that hosts it.
  const doc = $derived(def.example ? fullExample(def, values) : asDocument(imports(def), snippet(def, values)));
  const labHref = $derived(url('/lab') + '#' + encodeURIComponent(fullExample(def, values)));

  onMount(() => {
    initPrefs();
    isAvailable().then((ok) => (runnerOk = ok));
  });

  function qmlLog(level: LogLevel, message: string) {
    const time = ((performance.now() - t0) / 1000).toFixed(1) + 's';
    logs.push({ id: nextId++, signal: message, count: 1, time, level });
    if (logs.length > 80) logs.splice(0, logs.length - 80);
  }

  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
  let lastAt = 0;

  function emit(signal: string, args?: string) {
    const now = performance.now();
    const time = ((now - t0) / 1000).toFixed(1) + 's';
    // Collapse bursts (e.g. moved/valueChanged while dragging) into counted rows.
    const recent = now - lastAt < 1200;
    lastAt = now;
    // State flips (pressed: true / false) stay separate rows so the sequence is readable.
    const flip = /\b(true|false)\b/.test(args ?? '');
    const hit = recent && !flip ? logs.slice(-3).findLast((l) => l.signal === signal) : undefined;
    if (hit) {
      hit.count++;
      hit.args = args;
      hit.time = time;
      return;
    }
    logs.push({ id: nextId++, signal, args, count: 1, time });
    if (logs.length > 80) logs.splice(0, logs.length - 80);
  }

  function reset() {
    values = initialValues();
    logs = [];
  }

  // Group properties for the panel.
  const groups = $derived.by(() => {
    const map = new Map<string, typeof def.props>();
    for (const p of def.props) {
      const g = p.group ?? 'Properties';
      if (!map.has(g)) map.set(g, []);
      map.get(g)!.push(p);
    }
    return [...map];
  });
</script>

<section class="playground">
  <div class="stage-wrap">
    <div class="toolbar">
      <div class="styles" role="radiogroup" aria-label="Qt Quick Controls style">
        {#each QT_STYLES as s}
          <button role="radio" aria-checked={prefs.style === s} class:sel={prefs.style === s} onclick={() => (prefs.style = s)}>{s}</button>
        {/each}
      </div>
      <div class="tools">
        <button class="icon-btn" class:on={!prefs.dark} onclick={() => (prefs.dark = !prefs.dark)} title="Toggle light / dark theme" aria-label="Toggle light or dark theme">
          {#if prefs.dark}
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg>
          {:else}
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
          {/if}
        </button>
        <button class="pill" class:on={prefs.anatomy} onclick={() => (prefs.anatomy = !prefs.anatomy)} title="Outline the delegate parts this control is built from">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2.5"><rect x="3" y="3" width="18" height="18" rx="3" /></svg>
          Anatomy
        </button>
        <button class="icon-btn" onclick={reset} title="Reset everything" aria-label="Reset">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></svg>
        </button>
        <button
          class="pill run"
          class:on={real}
          disabled={!runnerOk}
          onclick={() => (real = !real)}
          title={runnerOk ? 'Render this snippet with real Qt, compiled to WebAssembly' : 'The real-QML runner is not part of this build'}
        >
          {#if real}
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6" /></svg>
            Back to replica
          {:else}
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M7 4l13 8-13 8z" /></svg>
            Run real QML
          {/if}
        </button>
      </div>
    </div>

    <div class="stage">
      {#if real}
        <div class="window real-window">
          <div class="titlebar">
            <span class="lights"><i></i><i></i><i></i></span>
            <span>Real Qt · WebAssembly · {prefs.style}</span>
          </div>
          <div class="real-surface">
            <RealQml source={doc} style={prefs.style} onlog={qmlLog} />
          </div>
        </div>
      {:else}
      <div
        class="qt-stage window"
        class:anatomy={prefs.anatomy}
        data-qt-style={prefs.style}
        data-qt-theme={prefs.dark ? 'dark' : 'light'}
      >
        <div class="titlebar">
          <span class="lights"><i></i><i></i><i></i></span>
          <span>{def.name} · {prefs.style}{prefs.dark ? ' Dark' : ''}</span>
        </div>
        <div class="surface">
          {#if Replica}<Replica bind:values {emit} />{/if}
        </div>
      </div>
      {/if}
    </div>

    {#if prefs.anatomy && def.parts.length}
      <div class="legend">
        {#each def.parts as part}
          <div class="part"><code data-p={part.name}>{part.name}</code><span>{part.doc}</span></div>
        {/each}
      </div>
    {/if}
  </div>

  <aside class="props" aria-label="Properties">
    <div class="props-head">
      <span>Properties</span>
      <span class="changed">{changedCount} changed from Qt defaults</span>
    </div>
    <div class="props-list">
      {#each groups as [group, props]}
        {#if groups.length > 1}<div class="group">{group}</div>{/if}
        {#each props as prop (prop.name)}
          <PropControl {prop} bind:values />
        {/each}
      {/each}
    </div>
  </aside>

  <div class="code-pane">
    <div class="tabs" role="tablist">
      <button role="tab" aria-selected={tab === 'snippet'} class:sel={tab === 'snippet'} onclick={() => (tab = 'snippet')}>Snippet</button>
      <button role="tab" aria-selected={tab === 'full'} class:sel={tab === 'full'} onclick={() => (tab = 'full')}>Full example · main.qml</button>
      <span class="tab-hint">only non-default properties are written</span>
      {#if runnerOk}<a class="lab" href={labHref} title="Edit and run this example in the Lab">Open in Lab ↗</a>{/if}
    </div>
    <CodeView {code} label={tab === 'snippet' ? 'snippet' : 'main.qml'} />
  </div>

  <div class="console-pane">
    <SignalConsole bind:logs signals={def.signals} />
  </div>
</section>

<style>
  .playground {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 340px;
    grid-template-areas: 'stage props' 'code console';
    gap: 14px;
    margin: 26px 0 10px;
  }
  .stage-wrap, .props, .code-pane, .console-pane {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    backdrop-filter: blur(14px);
    overflow: hidden;
  }
  .stage-wrap { grid-area: stage; display: flex; flex-direction: column; }
  .props { grid-area: props; display: flex; flex-direction: column; max-height: 560px; }
  .code-pane { grid-area: code; min-height: 280px; background: #0a0e13; }
  .console-pane { grid-area: console; max-height: 420px; min-height: 280px; }

  .toolbar {
    display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;
    padding: 10px 12px; border-bottom: 1px solid var(--line);
  }
  .styles { display: flex; padding: 3px; gap: 2px; background: rgba(0,0,0,.3); border: 1px solid var(--line); border-radius: 10px; }
  .styles button {
    font: 500 12.5px var(--font); color: var(--text-2); background: none; border: none; cursor: pointer;
    padding: 5px 12px; border-radius: 7px; transition: all 0.18s var(--ease);
  }
  .styles button:hover { color: var(--text); }
  .styles button.sel { color: var(--text); background: var(--panel-2); box-shadow: 0 1px 0 rgba(255,255,255,.06) inset, 0 2px 8px rgba(0,0,0,.35); }
  .tools { display: flex; align-items: center; gap: 6px; }
  .icon-btn, .pill {
    display: inline-flex; align-items: center; gap: 6px; height: 30px;
    font: 500 12.5px var(--font); color: var(--text-2); cursor: pointer;
    background: rgba(255,255,255,.03); border: 1px solid var(--line); border-radius: 8px;
    transition: all 0.15s;
  }
  .icon-btn { width: 30px; justify-content: center; }
  .pill { padding: 0 11px; }
  .icon-btn:hover, .pill:hover:not(:disabled) { color: var(--text); border-color: var(--line-2); }
  .pill.on { color: var(--accent-2); border-color: rgba(65,205,82,.4); background: rgba(65,205,82,.08); }
  .pill.run:not(:disabled) { color: var(--accent-2); border-color: rgba(65,205,82,.35); }
  .pill.run:disabled { color: var(--text-3); cursor: not-allowed; opacity: .6; }
  .real-window { width: min(560px, 100%); background: #1b1d21; }
  .real-window .titlebar { color: #8b93a0; border-bottom-color: rgba(255,255,255,.08); }
  .real-window .lights i { background: rgba(255,255,255,.18); }
  .real-surface { height: 340px; border-radius: 0 0 12px 12px; overflow: hidden; }
  .lab { font-size: 12px; font-weight: 600; color: var(--accent-2); margin-right: 92px; }
  .lab:hover { text-decoration: underline; }

  .stage {
    flex: 1;
    position: relative;
    display: grid; place-items: center;
    min-height: 430px;
    padding: 36px;
    overflow: hidden;
    background:
      radial-gradient(50% 60% at 50% 50%, rgba(65,205,82,.10), transparent 70%),
      radial-gradient(circle at 1px 1px, rgba(255,255,255,.07) 1px, transparent 0) 0 0 / 22px 22px;
  }
  .window {
    position: relative;
    min-width: 420px;
    border-radius: 12px;
    background: var(--q-window);
    box-shadow: 0 0 0 1px rgba(255,255,255,.08), 0 30px 80px -20px rgba(0,0,0,.7), 0 0 60px -10px rgba(65,205,82,.15);
    transition: background 0.3s;
  }
  .titlebar {
    display: flex; align-items: center; gap: 12px;
    height: 30px; padding: 0 12px;
    font: 500 11px var(--font); color: var(--q-text-dim);
    border-bottom: 1px solid color-mix(in srgb, var(--q-text) 8%, transparent);
  }
  .lights { display: flex; gap: 6px; }
  .lights i { width: 9px; height: 9px; border-radius: 50%; background: color-mix(in srgb, var(--q-text) 18%, transparent); }
  .surface { display: grid; place-items: center; min-height: 220px; padding: 48px 56px; }

  .legend {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 8px 18px;
    padding: 12px 16px; border-top: 1px solid var(--line); font-size: 12.5px; color: var(--text-2);
  }
  .part { display: flex; gap: 8px; align-items: baseline; }
  .part code { font: 600 11px var(--mono); padding: 2px 6px; border-radius: 5px; color: #0b0f14; background: #5aa8ff; flex: none; }
  .part code[data-p='contentItem'] { background: #41cd52; }
  .part code[data-p='handle'] { background: #ff7ab6; }
  .part code[data-p='highlight'] { background: #a58bff; }
  .part code[data-p='delegate'] { background: #f5b544; }

  .props-head {
    display: flex; align-items: baseline; justify-content: space-between;
    padding: 13px 16px; border-bottom: 1px solid var(--line);
    font-weight: 600; font-size: 13px;
  }
  .changed { font-weight: 400; font-size: 11.5px; color: var(--text-3); }
  .props-list { overflow-y: auto; flex: 1; }
  .group {
    padding: 14px 16px 6px; font: 600 10.5px var(--font); text-transform: uppercase; letter-spacing: .08em; color: var(--text-3);
  }

  .tabs { display: flex; align-items: center; gap: 4px; padding: 8px 10px 0; border-bottom: 1px solid var(--line); }
  .tabs button {
    font: 500 12.5px var(--font); color: var(--text-3); background: none; border: none; cursor: pointer;
    padding: 8px 10px; border-bottom: 2px solid transparent; margin-bottom: -1px;
  }
  .tabs button:hover { color: var(--text-2); }
  .tabs button.sel { color: var(--text); border-bottom-color: var(--accent); }
  .tab-hint { margin-left: auto; font-size: 11.5px; color: var(--text-3); padding-right: 16px; }

  @media (max-width: 1100px) {
    .playground { grid-template-columns: 1fr; grid-template-areas: 'stage' 'props' 'code' 'console'; }
    .props { max-height: 420px; }
  }
  @media (max-width: 600px) {
    .window { min-width: 0; width: 100%; }
    .surface { padding: 32px 16px; }
    .tab-hint { display: none; }
  }
</style>
