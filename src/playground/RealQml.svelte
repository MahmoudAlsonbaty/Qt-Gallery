<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { load, hostElement, setHooks, type LogLevel } from '../lib/runner';

  let {
    source,
    style,
    onlog = () => {},
  }: { source: string; style: string; onlog?: (level: LogLevel, message: string) => void } = $props();

  let slot: HTMLDivElement;
  let phase: 'loading' | 'ready' | 'failed' = $state('loading');
  let error = $state('');
  let loadError = $state('');
  let inst: Awaited<ReturnType<typeof load>> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastStyle = '';

  onMount(() => {
    slot.appendChild(hostElement());
    setHooks({
      onLog: (level, message) => onlog(level, message),
      onStatus: (status, detail) => {
        if (status === 'error') error = detail;
        else if (status === 'loaded') error = '';
      },
    });
    load(style)
      .then((i) => {
        inst = i;
        phase = 'ready';
        push();
      })
      .catch((e: Error) => {
        phase = 'failed';
        loadError = e.message;
      });
  });

  onDestroy(() => {
    clearTimeout(timer);
    setHooks({});
  });

  function push() {
    if (!inst) return;
    if (style !== lastStyle) {
      inst.setStyle(style);
      lastStyle = style;
    }
    inst.setQml(source);
  }

  // Re-run when the code or style changes, debounced so dragging a prop slider stays smooth.
  $effect(() => {
    void source;
    void style;
    clearTimeout(timer);
    timer = setTimeout(push, 120);
  });
</script>

<div class="real">
  <div class="slot" bind:this={slot}></div>
  {#if phase === 'loading'}
    <div class="overlay">
      <div class="spinner"></div>
      <b>Starting Qt for WebAssembly…</b>
      <span>The first run downloads about 30 MB, which your browser then caches.</span>
    </div>
  {:else if phase === 'failed'}
    <div class="overlay">
      <b>Couldn’t start the runner</b>
      <span>{loadError}</span>
    </div>
  {/if}
  {#if error}
    <pre class="err">{error}</pre>
  {/if}
</div>

<style>
  .real { position: relative; width: 100%; height: 100%; }
  .slot { position: absolute; inset: 0; }
  .overlay {
    position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 8px;
    text-align: center; padding: 20px; color: var(--text-2); font-size: 13px;
    background: rgba(7, 9, 13, 0.85);
  }
  .overlay b { color: var(--text); font-size: 14px; }
  .spinner {
    width: 28px; height: 28px; border-radius: 50%; margin-bottom: 6px;
    border: 3px solid rgba(65,205,82,.2); border-top-color: var(--accent);
    animation: spin 0.9s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }
  .err {
    position: absolute; left: 10px; right: 10px; bottom: 10px; margin: 0; max-height: 40%; overflow: auto;
    padding: 10px 12px; border-radius: 9px; font: 12px/1.5 var(--mono); white-space: pre-wrap;
    color: #ffb4b4; background: rgba(60, 10, 14, 0.92); border: 1px solid rgba(255, 90, 90, 0.35);
  }
</style>
