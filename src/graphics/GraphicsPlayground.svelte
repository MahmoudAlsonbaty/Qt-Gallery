<script lang="ts">
  import { onMount } from 'svelte';
  import type { ComponentDef, PropDef, Values } from '../lib/types';
  import { isAvailable, type LogLevel } from '../lib/runner';
  import { url } from '../lib/url';
  import { initPrefs } from '../lib/prefs.svelte';
  import RealQml from '../playground/RealQml.svelte';
  import CodeView from '../playground/CodeView.svelte';
  import PropControl from '../playground/PropControl.svelte';
  import Viewport from './Viewport.svelte';
  import { demos } from './index';

  let { def }: { def: ComponentDef } = $props();
  const demo = demos[def.replica.replace(/^graphics:/, '')];

  const defaults = (): Values => Object.fromEntries(def.props.map((p) => [p.name, p.default]));
  const presetValues = (id: string): Values => {
    const p = demo.presets.find((x) => x.id === id) ?? demo.presets[0];
    return { ...defaults(), ...structuredClone(p.values) };
  };

  let preset = $state(demo.presets[0].id);
  let values: Values = $state(presetValues(demo.presets[0].id));
  let stats: Record<string, string | number> = $state({});
  let guides = $state(true);
  let tab = $state(0);
  let real = $state(false);
  let runnerOk = $state(false);
  let stageKey = $state(0);

  interface Ev { id: number; time: string; text: string; detail?: string; level?: string; count: number }
  let events: Ev[] = $state([]);
  let nextId = 0;
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;

  onMount(() => {
    initPrefs();
    isAvailable().then((ok) => (runnerOk = ok));
  });

  function log(text: string, detail?: string, level?: string) {
    const time = ((performance.now() - t0) / 1000).toFixed(1) + 's';
    const last = events[events.length - 1];
    if (last && last.text === text && !level) {
      last.count++;
      last.detail = detail;
      last.time = time;
      return;
    }
    events.push({ id: nextId++, time, text, detail, level, count: 1 });
    if (events.length > 60) events.splice(0, events.length - 60);
  }
  const emit = (text: string, detail?: string) => log(text, detail);
  const qmlLog = (level: LogLevel, message: string) => log(message, undefined, level);

  function choose(id: string) {
    preset = id;
    values = presetValues(id);
    stats = {};
    tab = 0;
    stageKey++;
    log('example: ' + (demo.presets.find((p) => p.id === id)?.name ?? id));
  }
  function reset() {
    choose(preset);
  }

  const current = $derived(demo.presets.find((p) => p.id === preset) ?? demo.presets[0]);
  const main = $derived(demo.code(values, preset));
  const files = $derived([{ name: 'main.qml', code: main, lang: 'QML' }, ...(demo.files?.(values, preset) ?? [])]);
  const shown = $derived(files[Math.min(tab, files.length - 1)]);
  const labHref = $derived(url('/lab') + '#' + encodeURIComponent(main));

  const visible = $derived(def.props.filter((p) => demo.showProp?.(p.name, values, preset) ?? true));
  const groups = $derived.by(() => {
    const map = new Map<string, PropDef[]>();
    for (const p of visible) {
      const g = p.group ?? 'Properties';
      if (!map.has(g)) map.set(g, []);
      map.get(g)!.push(p);
    }
    return [...map];
  });
  const changed = $derived(visible.filter((p) => p.qt !== undefined && String(p.qt) !== String(values[p.name])).length);
  const statRows = $derived(Object.entries(stats));
</script>

<section class="gfx">
  <div class="stage-wrap">
    <div class="toolbar">
      <div class="examples" role="tablist" aria-label="Real-world examples">
        <span class="ex-label">Examples</span>
        {#each demo.presets as p}
          <button role="tab" aria-selected={preset === p.id} class:sel={preset === p.id} onclick={() => choose(p.id)} title={p.blurb}>{p.name}</button>
        {/each}
      </div>
      <div class="tools">
        {#if !demo.noGuides}
        <button class="pill" class:on={guides} onclick={() => (guides = !guides)} title="Show control points, handles and bounding boxes">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><circle cx="5" cy="19" r="2" /><circle cx="19" cy="5" r="2" /><path d="M5 17C5 9 9 5 17 5" stroke-dasharray="3 2.5" /></svg>
          Guides
        </button>
        {/if}
        <button class="icon-btn" onclick={reset} title="Reset this example" aria-label="Reset">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></svg>
        </button>
        <button
          class="pill run"
          class:on={real}
          disabled={!runnerOk}
          onclick={() => (real = !real)}
          title={runnerOk ? 'Render main.qml with real Qt, compiled to WebAssembly' : 'The real-QML runner is not part of this build'}
        >
          {#if real}
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6" /></svg>
            Back to preview
          {:else}
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M7 4l13 8-13 8z" /></svg>
            Run real QML
          {/if}
        </button>
      </div>
    </div>

    <div class="stage">
      <div class="window">
        <div class="titlebar">
          <span class="lights"><i></i><i></i><i></i></span>
          <span>{real ? 'Real Qt · WebAssembly' : `${def.name} · ${current.name}`}</span>
          <span class="dim">640 × 400</span>
        </div>
        {#if real}
          <div class="real-surface"><RealQml source={main} style="Basic" onlog={qmlLog} /></div>
        {:else}
          <Viewport>
            {#key stageKey}
              <demo.Stage bind:values bind:stats {emit} {guides} {preset} />
            {/key}
          </Viewport>
        {/if}
      </div>
    </div>

    {#if demo.Panel && !real}
      {#key stageKey}<demo.Panel bind:values {emit} />{/key}
    {/if}

    <div class="usecase">
      <div class="uc-text">
        <b>{current.name}</b>
        <span>{current.blurb}</span>
      </div>
      {#if demo.hint && !real}<div class="hint">{demo.hint}</div>{/if}
    </div>
  </div>

  <aside class="props" aria-label="Properties">
    <div class="props-head">
      <span>Properties</span>
      <span class="changed">{changed} changed from Qt defaults</span>
    </div>
    <div class="props-list">
      {#each groups as [group, props]}
        <div class="group">{group}</div>
        {#each props as prop (prop.name)}
          <PropControl {prop} bind:values />
        {/each}
      {/each}
    </div>
  </aside>

  <div class="code-pane">
    <div class="tabs" role="tablist">
      {#each files as f, i}
        <button role="tab" aria-selected={tab === i} class:sel={tab === i} onclick={() => (tab = i)}>
          {f.name}{#if f.lang && f.lang !== 'QML'}<small>{f.lang}</small>{/if}
        </button>
      {/each}
      <span class="tab-hint">the preview and this code always match</span>
      {#if runnerOk}<a class="lab" href={labHref} title="Edit and run this example in the Lab">Open in Lab ↗</a>{/if}
    </div>
    <CodeView code={shown.code} label={shown.name} />
  </div>

  <div class="inspector">
    <div class="bar"><span class="title"><span class="pulse"></span> Inspector</span></div>
    <div class="ins-body">
      {#if current.tries.length}
        <div class="tries">
          <div class="sub">Try this</div>
          <ul>{#each current.tries as t}<li>{@html t}</li>{/each}</ul>
        </div>
      {/if}
      {#if statRows.length}
        <div class="stats">
          <div class="sub">Live</div>
          {#each statRows as [k, v]}<div class="stat"><span>{k}</span><b>{v}</b></div>{/each}
        </div>
      {/if}
      <div class="events">
        <div class="sub">Events <button onclick={() => (events = [])} disabled={!events.length}>Clear</button></div>
        {#each events as e (e.id)}
          <div class="ev" data-level={e.level}>
            <span class="time">{e.time}</span>
            {#if e.level}<span class="src">qml</span>{/if}
            <span class="msg">{e.text}</span>
            {#if e.detail}<span class="det">{e.detail}</span>{/if}
            {#if e.count > 1}<span class="count">×{e.count}</span>{/if}
          </div>
        {:else}
          <div class="empty">Interact with the stage; handlers and repaints show up here.</div>
        {/each}
      </div>
    </div>
  </div>
</section>

<style>
  .gfx {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 340px;
    grid-template-areas: 'stage props' 'code inspector';
    gap: 14px;
    margin: 26px 0 10px;
  }
  .stage-wrap, .props, .code-pane, .inspector {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    backdrop-filter: blur(14px);
    overflow: hidden;
  }
  .stage-wrap { grid-area: stage; display: flex; flex-direction: column; min-width: 0; }
  .props { grid-area: props; display: flex; flex-direction: column; max-height: 640px; }
  .code-pane { grid-area: code; min-height: 300px; max-height: 620px; overflow: auto; background: #0a0e13; }
  .inspector { grid-area: inspector; display: flex; flex-direction: column; max-height: 620px; min-height: 300px; }

  .toolbar {
    display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;
    padding: 10px 12px; border-bottom: 1px solid var(--line);
  }
  .examples { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
  .ex-label { font: 600 10.5px var(--font); text-transform: uppercase; letter-spacing: .08em; color: var(--text-3); margin-right: 6px; }
  .examples button {
    font: 500 12.5px var(--font); color: var(--text-2); cursor: pointer;
    background: rgba(255,255,255,.03); border: 1px solid var(--line); border-radius: 8px; padding: 5px 11px;
    transition: all .15s var(--ease);
  }
  .examples button:hover { color: var(--text); border-color: var(--line-2); }
  .examples button.sel { color: #07130a; background: var(--accent); border-color: var(--accent); }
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

  .stage {
    flex: 1; display: grid; place-items: center; padding: 26px 22px;
    background:
      radial-gradient(50% 60% at 50% 50%, rgba(65,205,82,.08), transparent 70%),
      radial-gradient(circle at 1px 1px, rgba(255,255,255,.07) 1px, transparent 0) 0 0 / 22px 22px;
  }
  .window {
    width: min(640px, 100%); border-radius: 12px; overflow: hidden; background: #16191e;
    box-shadow: 0 0 0 1px rgba(255,255,255,.08), 0 30px 80px -20px rgba(0,0,0,.7), 0 0 60px -10px rgba(65,205,82,.15);
  }
  .titlebar {
    display: flex; align-items: center; gap: 12px; height: 30px; padding: 0 12px;
    font: 500 11px var(--font); color: #8b93a0; border-bottom: 1px solid rgba(255,255,255,.07);
  }
  .titlebar .dim { margin-left: auto; color: #555e6b; font-family: var(--mono); }
  .lights { display: flex; gap: 6px; }
  .lights i { width: 9px; height: 9px; border-radius: 50%; background: rgba(255,255,255,.16); }
  .real-surface { aspect-ratio: 640 / 400; position: relative; }

  .usecase {
    display: flex; flex-wrap: wrap; gap: 6px 18px; align-items: baseline; justify-content: space-between;
    padding: 12px 16px; border-top: 1px solid var(--line); font-size: 13px; color: var(--text-2);
  }
  .uc-text { display: flex; gap: 10px; align-items: baseline; flex-wrap: wrap; flex: 1 1 340px; }
  .uc-text b { color: var(--text); font-size: 13px; white-space: nowrap; }
  .hint { font-size: 12px; color: var(--text-3); }

  .props-head {
    display: flex; align-items: baseline; justify-content: space-between;
    padding: 13px 16px; border-bottom: 1px solid var(--line); font-weight: 600; font-size: 13px;
  }
  .changed { font-weight: 400; font-size: 11.5px; color: var(--text-3); }
  .props-list { overflow-y: auto; flex: 1; }
  .group { padding: 14px 16px 6px; font: 600 10.5px var(--font); text-transform: uppercase; letter-spacing: .08em; color: var(--text-3); }

  .tabs { position: sticky; top: 0; z-index: 3; background: #0a0e13; display: flex; align-items: center; gap: 4px; padding: 8px 10px 0; border-bottom: 1px solid var(--line); }
  .tabs button {
    font: 500 12.5px var(--font); color: var(--text-3); background: none; border: none; cursor: pointer;
    padding: 8px 10px; border-bottom: 2px solid transparent; margin-bottom: -1px;
  }
  .tabs button small { margin-left: 6px; font-size: 10px; color: var(--violet); }
  .tabs button:hover { color: var(--text-2); }
  .tabs button.sel { color: var(--text); border-bottom-color: var(--accent); }
  .tab-hint { margin-left: auto; font-size: 11.5px; color: var(--text-3); padding-right: 12px; }
  .lab { font-size: 12px; font-weight: 600; color: var(--accent-2); margin-right: 92px; white-space: nowrap; }
  .lab:hover { text-decoration: underline; }

  .bar { display: flex; align-items: center; padding: 10px 14px; border-bottom: 1px solid var(--line); font-size: 12px; }
  .title { display: flex; align-items: center; gap: 8px; font-weight: 600; color: var(--text); }
  .pulse { width: 7px; height: 7px; border-radius: 50%; background: var(--accent); animation: pulse 2s infinite; }
  @keyframes pulse { 0% { box-shadow: 0 0 0 0 rgba(65,205,82,.5); } 70% { box-shadow: 0 0 0 7px rgba(65,205,82,0); } 100% { box-shadow: 0 0 0 0 rgba(65,205,82,0); } }
  .ins-body { overflow-y: auto; flex: 1; min-height: 0; }
  .sub {
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 14px 4px; font: 600 10.5px var(--font); text-transform: uppercase; letter-spacing: .08em; color: var(--text-3);
  }
  .sub button {
    font: 500 11px var(--font); text-transform: none; letter-spacing: 0; color: var(--text-2);
    background: none; border: 1px solid var(--line-2); border-radius: 6px; padding: 2px 8px; cursor: pointer;
  }
  .sub button:disabled { opacity: .35; cursor: default; }
  .tries ul { margin: 0; padding: 0 14px 4px 30px; font-size: 12.5px; color: var(--text-2); line-height: 1.5; }
  .tries li { margin: 4px 0; }
  .tries :global(code) { font-size: 11.5px; color: var(--accent-2); }
  .stat { display: flex; justify-content: space-between; gap: 10px; padding: 3px 14px; font: 12.5px var(--mono); color: var(--text-2); }
  .stat b { color: var(--accent-2); font-weight: 500; }
  .events { padding-bottom: 8px; }
  .ev { display: flex; align-items: baseline; gap: 8px; padding: 3px 14px; font: 12px/1.5 var(--mono); animation: in .25s var(--ease); }
  @keyframes in { from { opacity: 0; transform: translateY(4px); } }
  .time { color: #3d4653; font-size: 11px; }
  .msg { color: #e6cc77; word-break: break-word; }
  .det { color: var(--text-2); }
  .src { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #07130a; background: var(--accent); border-radius: 4px; padding: 0 5px; }
  .ev[data-level] .msg { color: var(--text); white-space: pre-wrap; }
  .ev[data-level='warning'] .src { background: var(--amber); }
  .ev[data-level='warning'] .msg { color: var(--amber); }
  .ev[data-level='error'] .src { background: #ff6b6b; }
  .ev[data-level='error'] .msg { color: #ffb4b4; }
  .count { margin-left: auto; font: 600 10.5px var(--font); color: var(--accent-2); background: rgba(65,205,82,.12); border-radius: 999px; padding: 1px 7px; }
  .empty { padding: 4px 14px; font-size: 12.5px; color: var(--text-3); }

  @media (max-width: 1100px) {
    .gfx { grid-template-columns: 1fr; grid-template-areas: 'stage' 'props' 'code' 'inspector'; }
    .props { max-height: 460px; }
  }
  @media (max-width: 600px) {
    .stage { padding: 12px 8px; }
    .tab-hint { display: none; }
  }
</style>
