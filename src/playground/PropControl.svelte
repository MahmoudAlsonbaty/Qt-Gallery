<script lang="ts">
  import type { PropDef, Values } from '../lib/types';
  import { formatValue, isDefault } from '../lib/qml';
  import { isRecent } from '../lib/version';

  let { prop, values = $bindable() }: { prop: PropDef; values: Values } = $props();

  const v = $derived(values[prop.name]);
  const atDefault = $derived(isDefault(prop, v));
  const min = $derived(prop.min ?? 0);
  const max = $derived(prop.max ?? 100);
  const step = $derived(prop.step ?? (prop.type === 'int' ? 1 : 0.1));

  function set(nv: unknown) {
    values[prop.name] = nv;
  }
  function reset() {
    set(prop.qt ?? prop.default);
  }
</script>

<div class="row" class:changed={!atDefault && prop.qt !== undefined}>
  <div class="head">
    <label for="p-{prop.name}" title={prop.doc}>
      <span class="name">{prop.name}</span>
      {#if prop.min === -1 && v === -1}<span class="unset" title="-1 means not set">not set</span>{/if}
      {#if prop.live}<span class="live" title="The component writes this too — interact with it and watch">⇄</span>{/if}
      {#if prop.since && isRecent(prop.since)}<span class="badge recent" title="Added in Qt {prop.since}">{prop.since}+</span>{/if}
      {#if !atDefault && prop.qt !== undefined}
        <button class="reset" onclick={reset} title="Back to Qt's default ({formatValue(prop, prop.qt)})">reset</button>
      {/if}
    </label>
    {#if prop.type === 'real' || prop.type === 'int'}
      <input
        class="num"
        type="number"
        {min}
        {max}
        {step}
        value={prop.type === 'real' ? +Number(v).toFixed(2) : v}
        oninput={(e) => set(Number(e.currentTarget.value))}
      />
    {:else if prop.type === 'bool'}
      <button
        id="p-{prop.name}"
        class="toggle"
        class:on={v}
        role="switch"
        aria-checked={Boolean(v)}
        aria-label={prop.name}
        onclick={() => set(!v)}
      ><span></span></button>
    {:else if prop.type === 'color'}
      <input id="p-{prop.name}" class="color" type="color" value={String(v)} oninput={(e) => set(e.currentTarget.value)} />
    {/if}
  </div>

  {#if prop.type === 'real' || prop.type === 'int'}
    <input
      id="p-{prop.name}"
      class="range"
      type="range"
      {min}
      {max}
      {step}
      value={Number(v)}
      style:--p="{((Number(v) - min) / (max - min || 1)) * 100}%"
      oninput={(e) => set(Number(e.currentTarget.value))}
    />
  {:else if prop.type === 'enum' && (prop.options?.length ?? 0) > 6}
    <select id="p-{prop.name}" class="select" value={String(v)} onchange={(e) => set(e.currentTarget.value)}>
      {#each prop.options ?? [] as opt}<option value={opt}>{opt}</option>{/each}
    </select>
  {:else if prop.type === 'enum'}
    <div class="seg" role="radiogroup" aria-label={prop.name}>
      {#each prop.options ?? [] as opt}
        <button role="radio" aria-checked={v === opt} class:sel={v === opt} onclick={() => set(opt)} title={formatValue(prop, opt)}>{opt}</button>
      {/each}
    </div>
  {:else if prop.type === 'string'}
    <input id="p-{prop.name}" class="text" type="text" value={String(v)} oninput={(e) => set(e.currentTarget.value)} />
  {/if}

  {#if prop.doc}<p class="doc">{prop.doc}</p>{/if}
</div>

<style>
  .row { position: relative; padding: 12px 16px; border-bottom: 1px solid var(--line); }
  .row.changed::before {
    content: ''; position: absolute; left: 0; top: 12px; bottom: 12px; width: 2px;
    background: var(--accent); border-radius: 2px;
  }
  .head { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 24px; }
  label { display: flex; align-items: center; gap: 6px; cursor: default; }
  .name { font: 500 12.5px var(--mono); color: var(--text); }
  .live { color: var(--accent); font-size: 12px; }
  .unset { font: 500 10px var(--font); color: var(--text-3); border: 1px dashed var(--line-2); border-radius: 4px; padding: 0 5px; }
  .select {
    width: 100%; margin-top: 8px; font: 12.5px var(--mono); color: var(--text); cursor: pointer;
    background: rgba(255,255,255,.04); border: 1px solid var(--line); border-radius: 7px; padding: 5px 7px;
  }
  .select:focus { outline: none; border-color: var(--accent); }
  .select option { background: #12161c; }
  .doc { margin: 6px 0 0; font-size: 12px; line-height: 1.45; color: var(--text-3); }
  .reset {
    font: 500 10.5px var(--font); color: var(--text-3); background: none; border: 1px solid var(--line);
    border-radius: 5px; cursor: pointer; padding: 1px 6px;
  }
  .reset:hover { color: var(--accent-2); }

  .num {
    width: 72px; text-align: right; font: 12.5px var(--mono); color: var(--accent-2);
    background: rgba(255,255,255,.04); border: 1px solid var(--line); border-radius: 6px; padding: 3px 6px;
  }
  .num:focus { outline: none; border-color: var(--accent); }
  .num::-webkit-inner-spin-button { opacity: 0.4; }

  .range {
    -webkit-appearance: none; appearance: none; width: 100%; height: 22px; margin: 6px 0 0; background: none; cursor: pointer;
  }
  .range::-webkit-slider-runnable-track {
    height: 4px; border-radius: 2px;
    background: linear-gradient(90deg, var(--accent) var(--p), rgba(255,255,255,.1) var(--p));
  }
  .range::-moz-range-track { height: 4px; border-radius: 2px; background: rgba(255,255,255,.1); }
  .range::-moz-range-progress { height: 4px; border-radius: 2px; background: var(--accent); }
  .range::-webkit-slider-thumb {
    -webkit-appearance: none; width: 14px; height: 14px; margin-top: -5px; border-radius: 50%;
    background: #fff; box-shadow: 0 0 0 3px rgba(65,205,82,.35), 0 2px 6px rgba(0,0,0,.4);
  }
  .range::-moz-range-thumb { width: 14px; height: 14px; border: none; border-radius: 50%; background: #fff; }

  .toggle {
    width: 34px; height: 20px; border-radius: 999px; border: none; padding: 0; cursor: pointer;
    background: rgba(255,255,255,.12); position: relative; transition: background 0.2s var(--ease);
  }
  .toggle span {
    position: absolute; top: 3px; left: 3px; width: 14px; height: 14px; border-radius: 50%; background: #fff;
    transition: transform 0.2s var(--ease);
  }
  .toggle.on { background: var(--accent); }
  .toggle.on span { transform: translateX(14px); }

  .seg { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px; }
  .seg button {
    font: 500 11.5px var(--mono); color: var(--text-2); cursor: pointer;
    background: rgba(255,255,255,.03); border: 1px solid var(--line); border-radius: 6px; padding: 4px 8px;
    transition: all 0.15s;
  }
  .seg button:hover { color: var(--text); border-color: var(--line-2); }
  .seg button.sel { color: #07130a; background: var(--accent); border-color: var(--accent); }

  .text {
    width: 100%; margin-top: 8px; font: 13px var(--mono); color: var(--text);
    background: rgba(255,255,255,.04); border: 1px solid var(--line); border-radius: 7px; padding: 6px 9px;
  }
  .text:focus { outline: none; border-color: var(--accent); }
  .color { width: 34px; height: 22px; padding: 0; border: none; background: none; cursor: pointer; }
</style>
