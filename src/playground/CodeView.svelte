<script lang="ts">
  import { highlightLine } from '../lib/highlight';

  let { code, flash = true, label = '' }: { code: string; flash?: boolean; label?: string } = $props();

  let prev: string[] = [];
  let ready = false;
  let copied = $state(false);

  // Each line gets a key that changes when the line changes, so its flash animation replays.
  let gen = 0;
  const keys: string[] = [];
  const lines = $derived.by(() => {
    const ls = code.split('\n');
    const out = ls.map((text, i) => {
      const changed = ready && flash && prev[i] !== text;
      if (changed || keys[i] === undefined) keys[i] = `${i}:${++gen}`;
      return { text, html: highlightLine(text) || ' ', changed, key: keys[i] };
    });
    keys.length = ls.length;
    prev = ls;
    ready = true;
    return out;
  });

  async function copy() {
    await navigator.clipboard.writeText(code);
    copied = true;
    setTimeout(() => (copied = false), 1400);
  }
</script>

<div class="code">
  <button class="copy" onclick={copy} aria-label="Copy {label || 'code'}">
    {#if copied}
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12l5 5L20 7" /></svg>
      Copied
    {:else}
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" /></svg>
      Copy
    {/if}
  </button>
  <pre><code>{#each lines as line, i (line.key)}<span class="ln" class:flash={line.changed}><span class="no">{i + 1}</span>{@html line.html}</span>
{/each}</code></pre>
</div>

<style>
  .code { position: relative; }
  pre {
    margin: 0;
    padding: 16px 0;
    font: 13px/1.7 var(--mono);
    overflow-x: auto;
    color: #dbd7ca;
    counter-reset: line;
  }
  .ln { display: inline-block; min-width: 100%; padding-right: 18px; }
  .no {
    display: inline-block; width: 44px; padding-right: 16px; text-align: right;
    color: #3d4653; user-select: none;
  }
  .flash { animation: flash 1.1s var(--ease); }
  @keyframes flash {
    0% { background: rgba(65, 205, 82, 0.28); box-shadow: inset 3px 0 0 var(--accent); }
    100% { background: transparent; box-shadow: inset 3px 0 0 transparent; }
  }
  .copy {
    position: absolute; top: 10px; right: 10px; z-index: 2;
    display: inline-flex; align-items: center; gap: 6px;
    font: 500 12px var(--font); color: var(--text-2);
    background: var(--panel-2); border: 1px solid var(--line-2); border-radius: 8px;
    padding: 5px 10px; cursor: pointer; transition: color 0.15s, border-color 0.15s;
  }
  .copy:hover { color: var(--text); border-color: var(--accent); }
</style>
