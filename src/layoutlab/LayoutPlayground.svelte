<script lang="ts">
  import { onMount } from 'svelte';
  import type { ComponentDef, PropDef } from '../lib/types';
  import { prefs, initPrefs, QT_STYLES } from '../lib/prefs.svelte';
  import { isAvailable } from '../lib/runner';
  import { url } from '../lib/url';
  import RealQml from '../playground/RealQml.svelte';
  import CodeView from '../playground/CodeView.svelte';
  import PropControl from '../playground/PropControl.svelte';
  import NodeView from './NodeView.svelte';
  import { layoutTree, METRICS, type Hint } from './engine';
  import { snippet, fullExample, importsFor } from './codegen';
  import { LEAVES, CONTAINERS, KIND_HINT, isContainer, isLayout, qmlType, type Kind, type LNode } from './kinds';
  import { build, find, create, clone, remove, move, defsFor, count, walk, type Spec } from './tree';

  let { def }: { def: ComponentDef } = $props();
  const spec = (def.lab ?? { kind: 'RowLayout' }) as Spec;
  const MAX_NODES = 60;

  let root: LNode = $state(build(spec));
  let selected = $state(1);
  let hovered: number | null = $state(null);
  let guides = $state(true);
  let tab: 'snippet' | 'full' = $state('snippet');
  let real = $state(false);
  let runnerOk = $state(false);
  let fontsTick = $state(0);
  let resizing = $state(false);
  let resizedAt = 0;

  // Text is measured with the stage font once we are in a browser; until then (and on the
  // server) an estimate keeps the first render identical on both sides.
  let ctx: CanvasRenderingContext2D | null = null;
  const FONT = "'Inter Variable', 'Segoe UI', Roboto, sans-serif";
  const measure = (s: string, px: number) => {
    if (!ctx) return s.length * px * 0.55;
    ctx.font = `${px}px ${FONT}`;
    return ctx.measureText(s).width;
  };
  const geo = $derived.by(() => {
    void fontsTick;
    return layoutTree(root, measure, prefs.style);
  });

  onMount(() => {
    initPrefs();
    isAvailable().then((ok) => (runnerOk = ok));
    ctx = document.createElement('canvas').getContext('2d');
    fontsTick++;
    document.fonts?.ready.then(() => fontsTick++);
  });

  const sel = $derived(find(root, selected) ?? { node: root, parent: undefined });
  const selGeo = $derived(geo.get(sel.node.uid));
  const defs = $derived(defsFor(root, sel.node.uid));
  const groups = $derived.by(() => {
    const map = new Map<string, PropDef[]>();
    for (const p of defs) {
      const g = p.group ?? qmlType(sel.node.kind);
      if (!map.has(g)) map.set(g, []);
      map.get(g)!.push(p);
    }
    return [...map];
  });
  const changedCount = $derived(
    defs.filter((p) => p.qt !== undefined && String(p.qt) !== String(sel.node.props[p.name])).length,
  );
  const target = $derived(isContainer(sel.node.kind) ? sel.node : (sel.parent ?? root));
  const full = $derived(count(root) >= MAX_NODES);

  const code = $derived(tab === 'snippet' ? snippet(root) : fullExample(root, def.name));
  const doc = $derived(`${importsFor(root)}\n\n${snippet(root)}\n`);
  const labHref = $derived(url('/lab') + '#' + encodeURIComponent(fullExample(root, def.name)));

  const rows = $derived.by(() => {
    const out: { node: LNode; parent?: LNode; depth: number }[] = [];
    const go = (n: LNode, parent: LNode | undefined, depth: number) => {
      out.push({ node: n, parent, depth });
      n.children.forEach((c) => go(c, n, depth + 1));
    };
    go(root, undefined, 0);
    return out;
  });

  function select(uid: number) {
    selected = uid;
    // Picking a hidden page of a StackLayout brings it to the front.
    const hit = find(root, uid);
    if (hit?.parent?.kind === 'StackLayout') {
      hit.parent.props.currentIndex = hit.parent.children.indexOf(hit.node);
    }
  }

  function add(kind: Kind) {
    if (full) return;
    const parent = target;
    const n = create(root, kind, parent);
    if (parent.kind === 'Anchors') {
      const k = parent.children.length;
      n.props.x = 12 + (k % 5) * 24;
      n.props.y = 12 + (k % 5) * 18;
    }
    if (parent === sel.node) parent.children.push(n);
    else parent.children.splice(parent.children.indexOf(sel.node) + 1, 0, n);
    selected = n.uid;
  }

  function del(uid: number) {
    const hit = find(root, uid);
    if (!hit?.parent) return;
    const i = hit.parent.children.indexOf(hit.node);
    remove(root, uid);
    const sibs = hit.parent.children;
    selected = sibs.length ? sibs[Math.min(i, sibs.length - 1)].uid : hit.parent.uid;
  }

  function dup(uid: number) {
    const hit = find(root, uid);
    if (!hit?.parent || full) return;
    const c = clone(root, hit.node);
    hit.parent.children.splice(hit.parent.children.indexOf(hit.node) + 1, 0, c);
    selected = c.uid;
  }

  function reset() {
    root = build(spec);
    selected = 1;
  }

  function onkey(e: KeyboardEvent) {
    const t = e.target as HTMLElement;
    if (t.closest('input, textarea, select, [contenteditable]')) return;
    if (!document.querySelector('.layout-lab')?.contains(document.activeElement) && document.activeElement !== document.body) return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && selected !== root.uid) {
      e.preventDefault();
      del(selected);
    } else if (e.key === 'Escape') {
      selected = root.uid;
    }
  }

  function startResize(e: PointerEvent, axis: 'w' | 'h' | 'wh') {
    const g = geo.get(root.uid);
    if (!g) return;
    e.preventDefault();
    const sx = e.clientX, sy = e.clientY, w0 = g.w, h0 = g.h;
    resizing = true;
    const mv = (ev: PointerEvent) => {
      if (axis !== 'h') root.props.width = Math.max(20, Math.min(900, Math.round(w0 + ev.clientX - sx)));
      if (axis !== 'w') root.props.height = Math.max(20, Math.min(700, Math.round(h0 + ev.clientY - sy)));
    };
    const up = () => {
      resizing = false;
      resizedAt = performance.now();
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
  }

  const fmt = (v: number) => (v === Infinity ? '∞' : String(Math.round(v * 10) / 10));
  const hintText = (h?: Hint) => (h ? `${fmt(h.min)} · ${fmt(h.pref)} · ${fmt(h.max)}` : '');
  const flags = (n: LNode, parent?: LNode) => {
    const f: string[] = [];
    if (parent && isLayout(parent.kind) && parent.kind !== 'StackLayout') {
      if (n.props['Layout.fillWidth']) f.push('↔');
      if (n.props['Layout.fillHeight']) f.push('↕');
    }
    return f.join(' ');
  };
  const DOT: Record<string, string> = {
    Rectangle: '#41cd52', Item: '#8b93a0', Label: '#c9d1d9', Button: '#5aa8ff', TextField: '#5aa8ff', Slider: '#5aa8ff', CheckBox: '#5aa8ff',
  };
</script>

<svelte:window onkeydown={onkey} />

<section class="playground layout-lab">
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
        <button class="pill" class:on={guides} onclick={() => (guides = !guides)} title="Show cells, spacing, padding and anchor lines">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2.5"><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M12 3v18" /></svg>
          Guides
        </button>
        <button class="icon-btn" onclick={reset} title="Back to the starting example" aria-label="Reset">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></svg>
        </button>
        <button
          class="pill run"
          class:on={real}
          disabled={!runnerOk}
          onclick={() => (real = !real)}
          title={runnerOk ? 'Render this layout with real Qt, compiled to WebAssembly' : 'The real-QML runner is not part of this build'}
        >
          {#if real}
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6" /></svg>
            Back to lab
          {:else}
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M7 4l13 8-13 8z" /></svg>
            Run real QML
          {/if}
        </button>
      </div>
    </div>

    <div class="stage" class:no-anim={resizing}>
      {#if real}
        <div class="window real-window">
          <div class="titlebar">
            <span class="lights"><i></i><i></i><i></i></span>
            <span>Real Qt · WebAssembly · {prefs.style}</span>
          </div>
          <div class="real-surface">
            <RealQml source={doc} style={prefs.style} />
          </div>
        </div>
      {:else}
        <div class="qt-stage window" data-qt-style={prefs.style} data-qt-theme={prefs.dark ? 'dark' : 'light'}>
          <div class="titlebar">
            <span class="lights"><i></i><i></i><i></i></span>
            <span>{def.name} · {prefs.style}{prefs.dark ? ' Dark' : ''}</span>
          </div>
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
          <div class="surface" onclick={() => { if (performance.now() - resizedAt > 250) selected = root.uid; }}>
            {#if geo.get(root.uid)}
              {@const rg = geo.get(root.uid)!}
              <div class="root-box" style:--lab-font="{METRICS[prefs.style].font}px" style:width="{Math.max(0, rg.w)}px" style:height="{Math.max(0, rg.h)}px">
                <div class="root-inner">
                  <NodeView node={root} {geo} {selected} {hovered} {guides} onselect={select} onhover={(u) => (hovered = u)} />
                </div>
                <span class="grip gw" role="presentation" onpointerdown={(e) => startResize(e, 'w')} title="Drag to change the width"></span>
                <span class="grip gh" role="presentation" onpointerdown={(e) => startResize(e, 'h')} title="Drag to change the height"></span>
                <span class="grip gwh" role="presentation" onpointerdown={(e) => startResize(e, 'wh')} title="Drag to resize"></span>
              </div>
            {/if}
          </div>
        </div>
      {/if}
    </div>

    {#if guides && !real}
      <div class="legend">
        <span><i class="lg cell"></i>cell</span>
        <span><i class="lg gap"></i>spacing</span>
        <span><i class="lg pad"></i>padding</span>
        <span><i class="lg anc"></i>anchor</span>
        <span class="tip">Control sizes follow the {prefs.style} style · Click an item to edit it · drag the green corner to resize · <kbd>Del</kbd> removes · <kbd>Esc</kbd> selects the root</span>
      </div>
    {/if}
  </div>

  <aside class="props" aria-label="Items and properties">
    <div class="props-head">
      <span>Items</span>
      <span class="changed">{count(root)} / {MAX_NODES}</span>
    </div>
    <div class="outline">
      {#each rows as r (r.node.uid)}
        {@const hidden = geo.get(r.node.uid)?.hidden}
        <div class="orow" class:sel={r.node.uid === selected} class:hidden style:padding-left="{8 + r.depth * 14}px"
          onpointerenter={() => (hovered = r.node.uid)} onpointerleave={() => (hovered = null)} role="presentation">
          <button class="oname" onclick={() => select(r.node.uid)}>
            {#if isContainer(r.node.kind)}
              <svg class="ico" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2" y="2" width="12" height="12" rx="2" stroke-dasharray="2.5 2" /></svg>
            {:else}
              <span class="dot" style:background={r.node.kind === 'Rectangle' ? String(r.node.props.color) : DOT[r.node.kind]}></span>
            {/if}
            <span class="oid">{r.node.id}</span>
            <span class="okind">{qmlType(r.node.kind)}</span>
            {#if flags(r.node, r.parent)}<span class="oflag" title="Layout.fillWidth / fillHeight">{flags(r.node, r.parent)}</span>{/if}
            {#if hidden}<span class="oflag" title="Not shown">hidden</span>{/if}
          </button>
          {#if r.depth > 0}
            <span class="oact">
              <button onclick={() => move(root, r.node.uid, -1)} title="Move up (earlier in the list)" aria-label="Move up">↑</button>
              <button onclick={() => move(root, r.node.uid, 1)} title="Move down" aria-label="Move down">↓</button>
              <button onclick={() => dup(r.node.uid)} title="Duplicate" aria-label="Duplicate" disabled={full}>⧉</button>
              <button onclick={() => del(r.node.uid)} title="Remove" aria-label="Remove">✕</button>
            </span>
          {/if}
        </div>
      {/each}
    </div>

    <div class="add">
      <div class="add-head">Add to <code>{target.id}</code>{#if target !== sel.node} <span>after {sel.node.id}</span>{/if}</div>
      <div class="chips">
        {#each LEAVES as k}
          <button class="chip" onclick={() => add(k)} title={KIND_HINT[k]} disabled={full}>{k}</button>
        {/each}
      </div>
      <div class="chips">
        {#each CONTAINERS as k}
          <button class="chip box" onclick={() => add(k)} title={KIND_HINT[k]} disabled={full}>{k}</button>
        {/each}
      </div>
    </div>

    <div class="props-head sub">
      <span><code class="selid">{sel.node.id}</code> {qmlType(sel.node.kind)}{#if sel.parent} <small>in {sel.parent.id}</small>{/if}</span>
      <span class="changed">{changedCount} changed</span>
    </div>
    <div class="props-list">
      {#if selGeo}
        <div class="sel-info">
          {#if selGeo.hidden}
            <div class="geo-line">Not shown</div>
          {:else}
            <div class="geo-line">
              <span>x <b>{fmt(selGeo.x)}</b></span><span>y <b>{fmt(selGeo.y)}</b></span>
              <span><b>{fmt(selGeo.w)} × {fmt(selGeo.h)}</b></span>
            </div>
          {/if}
          {#if selGeo.hintW && selGeo.hintH}
            <div class="hints">
              <span>width <em>min · pref · max</em> {hintText(selGeo.hintW)}{selGeo.fillW ? ' · fills' : ''}</span>
              <span>height {hintText(selGeo.hintH)}{selGeo.fillH ? ' · fills' : ''}</span>
            </div>
          {/if}
          {#each selGeo.notes as note}<p class="note">{note}</p>{/each}
        </div>
      {/if}
      {#key sel.node.uid}
        {#each groups as [group, props]}
          <div class="group">{group}</div>
          {#each props as prop (prop.name)}
            <PropControl {prop} bind:values={sel.node.props} />
          {/each}
        {/each}
        {#if !groups.length}<p class="empty-props">An Item has no properties of its own here.</p>{/if}
      {/key}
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
    <div class="geo-head">
      <span>Geometry</span>
      <span class="changed">relative to the parent · hints as min · pref · max</span>
    </div>
    <div class="geo-table">
      <table>
        <thead><tr><th>item</th><th>x, y</th><th>size</th><th>hints (w / h)</th></tr></thead>
        <tbody>
          {#each rows as r (r.node.uid)}
            {@const g = geo.get(r.node.uid)}
            <tr class:sel={r.node.uid === selected} class:hidden={g?.hidden} onclick={() => select(r.node.uid)}
              onpointerenter={() => (hovered = r.node.uid)} onpointerleave={() => (hovered = null)}>
              <td style:padding-left="{8 + r.depth * 12}px"><code>{r.node.id}</code>{#if g?.notes.length}<span class="nb" title={g.notes.join('\n')}>!</span>{/if}</td>
              {#if g && !g.hidden}
                <td>{fmt(g.x)}, {fmt(g.y)}</td>
                <td>{fmt(g.w)} × {fmt(g.h)}</td>
                <td class="hint-cell">
                  {#if g.hintW}<span class:fill={g.fillW}>{hintText(g.hintW)}</span><span class:fill={g.fillH}>{hintText(g.hintH)}</span>{/if}
                </td>
              {:else}
                <td colspan="3" class="dim">hidden</td>
              {/if}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
</section>

<style>
  .playground {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 350px;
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
  .stage-wrap { grid-area: stage; display: flex; flex-direction: column; min-height: 560px; }
  .props { grid-area: props; display: flex; flex-direction: column; height: 760px; }
  .code-pane { grid-area: code; min-height: 300px; max-height: 520px; overflow: auto; background: #0a0e13; }
  .console-pane { grid-area: console; max-height: 520px; min-height: 300px; display: flex; flex-direction: column; }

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
  .real-window { width: min(640px, 100%); background: #1b1d21; }
  .real-window .titlebar { color: #8b93a0; border-bottom-color: rgba(255,255,255,.08); }
  .real-window .lights i { background: rgba(255,255,255,.18); }
  .real-surface { height: 420px; border-radius: 0 0 12px 12px; overflow: hidden; }
  .lab { font-size: 12px; font-weight: 600; color: var(--accent-2); margin-right: 92px; }
  .lab:hover { text-decoration: underline; }

  .stage {
    flex: 1;
    position: relative;
    display: grid; place-items: center;
    padding: 28px;
    overflow: auto;
    background:
      radial-gradient(50% 60% at 50% 50%, rgba(65,205,82,.08), transparent 70%),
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
  .surface { display: grid; place-items: center; min-height: 260px; padding: 44px 48px; }
  .root-box { position: relative; }
  .root-inner { position: absolute; inset: 0; }
  .grip { position: absolute; z-index: 10; }
  .gw { top: 0; bottom: 0; right: -7px; width: 8px; cursor: ew-resize; }
  .gh { left: 0; right: 0; bottom: -7px; height: 8px; cursor: ns-resize; }
  .gwh {
    right: -9px; bottom: -9px; width: 12px; height: 12px; cursor: nwse-resize;
    border-radius: 3px; background: #41cd52; box-shadow: 0 0 0 2px var(--q-window);
  }
  .gw:hover, .gh:hover { background: rgba(65,205,82,.35); border-radius: 3px; }

  .legend {
    display: flex; flex-wrap: wrap; align-items: center; gap: 6px 16px;
    padding: 10px 16px; border-top: 1px solid var(--line); font-size: 12px; color: var(--text-2);
  }
  .legend > span { display: inline-flex; align-items: center; gap: 6px; }
  .lg { display: inline-block; width: 14px; height: 10px; border-radius: 2px; }
  .lg.cell { border: 1px dashed rgba(90,168,255,.9); background: rgba(90,168,255,.1); }
  .lg.gap { background: repeating-linear-gradient(45deg, rgba(255,122,182,.7) 0 2px, rgba(255,122,182,.2) 2px 5px); }
  .lg.pad { border: 3px solid rgba(65,205,82,.45); }
  .lg.anc { height: 2px; background: #f5b544; }
  .tip { margin-left: auto; color: var(--text-3); font-size: 11.5px; }
  kbd { font: 500 10.5px var(--mono); padding: 0 4px; border: 1px solid var(--line-2); border-radius: 4px; }

  .props-head {
    display: flex; align-items: baseline; justify-content: space-between; gap: 8px;
    padding: 11px 14px; border-bottom: 1px solid var(--line);
    font-weight: 600; font-size: 13px;
  }
  .props-head.sub { border-top: 1px solid var(--line); }
  .props-head small { font-weight: 400; color: var(--text-3); }
  .selid { font: 600 12.5px var(--mono); color: var(--accent-2); }
  .changed { font-weight: 400; font-size: 11.5px; color: var(--text-3); white-space: nowrap; }

  .outline { max-height: 210px; overflow-y: auto; padding: 4px 0; flex: none; }
  .orow { display: flex; align-items: center; gap: 4px; padding-right: 6px; }
  .orow.sel { background: rgba(65,205,82,.1); box-shadow: inset 2px 0 0 var(--accent); }
  .orow.hidden .oname { opacity: .55; }
  .oname {
    flex: 1; min-width: 0; display: flex; align-items: center; gap: 7px; padding: 5px 4px;
    background: none; border: none; color: var(--text); cursor: pointer; text-align: left; font: 12.5px var(--font);
  }
  .dot { width: 9px; height: 9px; border-radius: 3px; flex: none; }
  .ico { color: var(--text-3); flex: none; }
  .oid { font: 500 12px var(--mono); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .okind { color: var(--text-3); font-size: 11.5px; white-space: nowrap; }
  .oflag { font: 600 10px var(--mono); color: var(--accent-2); background: rgba(65,205,82,.1); padding: 0 4px; border-radius: 4px; }
  .oact { display: flex; gap: 1px; opacity: 0; transition: opacity .12s; }
  .orow:hover .oact, .orow.sel .oact { opacity: 1; }
  .oact button {
    width: 22px; height: 22px; display: grid; place-items: center; cursor: pointer;
    background: none; border: 1px solid transparent; border-radius: 5px; color: var(--text-2); font-size: 12px;
  }
  .oact button:hover:not(:disabled) { border-color: var(--line-2); color: var(--text); }
  .oact button:disabled { opacity: .35; cursor: default; }

  .add { padding: 10px 12px 12px; border-top: 1px solid var(--line); flex: none; }
  .add-head { font-size: 11.5px; color: var(--text-3); margin-bottom: 7px; }
  .add-head code { font: 600 11.5px var(--mono); color: var(--text); }
  .chips { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
  .chip {
    font: 500 11.5px var(--font); color: var(--text-2); cursor: pointer;
    background: rgba(255,255,255,.03); border: 1px solid var(--line); border-radius: 6px; padding: 3px 7px;
    transition: all .15s;
  }
  .chip:hover:not(:disabled) { color: var(--text); border-color: var(--accent); }
  .chip.box { border-style: dashed; }
  .chip:disabled { opacity: .4; cursor: not-allowed; }

  .props-list { overflow-y: auto; flex: 1; }
  .group { padding: 14px 16px 6px; font: 600 10.5px var(--font); text-transform: uppercase; letter-spacing: .08em; color: var(--text-3); }
  .sel-info { padding: 10px 16px 12px; border-bottom: 1px solid var(--line); font-size: 12px; color: var(--text-2); }
  .geo-line { display: flex; gap: 14px; font: 12px var(--mono); }
  .geo-line b { color: var(--text); font-weight: 600; }
  .hints { display: flex; flex-direction: column; gap: 2px; margin-top: 6px; font: 11.5px var(--mono); color: var(--text-3); }
  .hints em { font-style: normal; color: var(--text-3); opacity: .7; }
  .note { margin: 6px 0 0; padding: 5px 8px; font-size: 11.5px; line-height: 1.4; color: #f5c26b; background: rgba(245,181,68,.08); border-radius: 6px; }
  .empty-props { padding: 12px 16px; font-size: 12px; color: var(--text-3); }

  .tabs { display: flex; align-items: center; gap: 4px; padding: 8px 10px 0; border-bottom: 1px solid var(--line); position: sticky; top: 0; background: #0a0e13; z-index: 1; }
  .tabs button {
    font: 500 12.5px var(--font); color: var(--text-3); background: none; border: none; cursor: pointer;
    padding: 8px 10px; border-bottom: 2px solid transparent; margin-bottom: -1px;
  }
  .tabs button:hover { color: var(--text-2); }
  .tabs button.sel { color: var(--text); border-bottom-color: var(--accent); }
  .tab-hint { margin-left: auto; font-size: 11.5px; color: var(--text-3); padding-right: 16px; }

  .geo-head { display: flex; align-items: baseline; justify-content: space-between; padding: 12px 14px; border-bottom: 1px solid var(--line); font-weight: 600; font-size: 13px; }
  .geo-table { overflow: auto; flex: 1; }
  table { width: 100%; border-collapse: collapse; font: 11.5px var(--mono); }
  th { position: sticky; top: 0; background: var(--panel-2, #151a21); text-align: left; font: 600 10.5px var(--font); text-transform: uppercase; letter-spacing: .06em; color: var(--text-3); padding: 7px 8px; }
  td { padding: 5px 8px; color: var(--text-2); white-space: nowrap; border-top: 1px solid var(--line); }
  td code { color: var(--text); font: 500 11.5px var(--mono); }
  .hint-cell span { display: block; line-height: 1.35; }
  .hint-cell .fill { color: var(--accent-2); }
  td.dim { color: var(--text-3); }
  tr { cursor: pointer; }
  tr:hover td { background: rgba(255,255,255,.03); }
  tr.sel td { background: rgba(65,205,82,.1); }
  tr.hidden td { opacity: .6; }
  .nb { display: inline-grid; place-items: center; width: 14px; height: 14px; margin-left: 6px; border-radius: 50%; background: rgba(245,181,68,.2); color: #f5b544; font: 700 10px var(--font); }

  @media (max-width: 1100px) {
    .playground { grid-template-columns: 1fr; grid-template-areas: 'stage' 'props' 'code' 'console'; }
    .props { height: auto; max-height: 820px; }
  }
  @media (max-width: 600px) {
    .window { min-width: 0; width: 100%; }
    .surface { padding: 32px 16px; }
    .tab-hint, .tip { display: none; }
  }
</style>
