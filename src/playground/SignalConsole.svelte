<script lang="ts" module>
  export interface LogEntry {
    id: number;
    signal: string;
    args?: string;
    count: number;
    time: string;
    /** Set for output from the real Qt runner (console.log, warnings, errors). */
    level?: string;
  }
</script>

<script lang="ts">
  import type { SignalDef } from '../lib/types';

  let { logs = $bindable(), signals }: { logs: LogEntry[]; signals: SignalDef[] } = $props();

  const handler = (s: string) => 'on' + s[0].toUpperCase() + s.slice(1);
  const docFor = (s: string) => signals.find((x) => x.name === s)?.doc ?? '';
  let list: HTMLDivElement;

  $effect(() => {
    void logs.length;
    void logs[logs.length - 1]?.count;
    list?.scrollTo({ top: list.scrollHeight, behavior: 'smooth' });
  });
</script>

<div class="console">
  <div class="bar">
    <span class="title"><span class="pulse"></span> Signal console</span>
    <span class="hint">interact with the component — handlers fire here</span>
    <button onclick={() => (logs = [])} disabled={!logs.length}>Clear</button>
  </div>
  <div class="list" bind:this={list} aria-live="polite">
    {#each logs as log (log.id)}
      <div class="entry" data-level={log.level} title={log.level ? `From real Qt (${log.level})` : docFor(log.signal)}>
        <span class="time">{log.time}</span>
        {#if log.level}
          <span class="src">qml</span><span class="msg">{log.signal}</span>
        {:else}
          <span class="sig">{handler(log.signal)}</span>
        {/if}
        {#if log.args}<span class="args">{log.args}</span>{/if}
        {#if log.count > 1}<span class="count">×{log.count}</span>{/if}
      </div>
    {:else}
      <div class="empty">
        Signals this component can emit:
        {#each signals as s}<code title={s.doc}>{handler(s.name)}</code>{/each}
      </div>
    {/each}
  </div>
</div>

<style>
  .console { display: flex; flex-direction: column; height: 100%; min-height: 0; }
  .bar {
    display: flex; align-items: center; gap: 10px; padding: 10px 14px;
    border-bottom: 1px solid var(--line); font-size: 12px;
  }
  .title { display: flex; align-items: center; gap: 8px; font-weight: 600; color: var(--text); }
  .pulse { width: 7px; height: 7px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 0 0 var(--accent-glow); animation: pulse 2s infinite; }
  @keyframes pulse { 0% { box-shadow: 0 0 0 0 rgba(65,205,82,.5); } 70% { box-shadow: 0 0 0 7px rgba(65,205,82,0); } 100% { box-shadow: 0 0 0 0 rgba(65,205,82,0); } }
  .hint { color: var(--text-3); flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .bar button {
    font: 500 11.5px var(--font); color: var(--text-2); background: none; border: 1px solid var(--line-2);
    border-radius: 6px; padding: 3px 9px; cursor: pointer;
  }
  .bar button:disabled { opacity: 0.35; cursor: default; }
  .list { flex: 1; overflow-y: auto; padding: 8px 0; font: 12.5px/1.5 var(--mono); min-height: 0; }
  .entry { display: flex; align-items: baseline; gap: 10px; padding: 3px 14px; animation: in 0.25s var(--ease); }
  .entry:hover { background: rgba(255,255,255,.03); }
  @keyframes in { from { opacity: 0; transform: translateY(4px); } }
  .time { color: #3d4653; font-size: 11px; }
  .sig { color: #e6cc77; }
  .args { color: var(--text-2); }
  .src { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #07130a; background: var(--accent); border-radius: 4px; padding: 0 5px; }
  .msg { color: var(--text); white-space: pre-wrap; word-break: break-word; }
  .entry[data-level='warning'] .src { background: var(--amber); }
  .entry[data-level='warning'] .msg { color: var(--amber); }
  .entry[data-level='error'] .src, .entry[data-level='fatal'] .src { background: #ff6b6b; }
  .entry[data-level='error'] .msg, .entry[data-level='fatal'] .msg { color: #ffb4b4; }
  .count {
    margin-left: auto; font: 600 10.5px var(--font); color: var(--accent-2);
    background: rgba(65,205,82,.12); border-radius: 999px; padding: 1px 7px;
  }
  .empty { padding: 8px 14px; color: var(--text-3); font-family: var(--font); font-size: 12.5px; line-height: 2; }
  .empty code {
    margin: 0 4px; font: 11.5px var(--mono); color: #e6cc77; background: rgba(230,204,119,.08);
    border: 1px solid rgba(230,204,119,.15); border-radius: 5px; padding: 1px 6px;
  }
</style>
