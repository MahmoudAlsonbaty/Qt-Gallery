<script lang="ts">
  // Play / pause / stop / complete, a scrubber and a slow-motion switch for a Player.
  import type { Player } from './player.svelte';

  let { player, label = 'anim' }: { player: Player; label?: string } = $props();

  const d = $derived(player.duration);
  const loops = $derived(player.loops);
  const loopText = $derived(loops === Infinity ? `loop ${player.loop + 1} / ∞` : loops > 1 ? `loop ${player.loop + 1} / ${loops}` : '');
  const SPEEDS = [0.1, 0.25, 0.5, 1];
</script>

<div class="transport">
  <div class="btns">
    <button class="main" onclick={() => player.restart()} title="{label}.restart()">
      <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M7 4l13 8-13 8z" /></svg>
      {player.running ? 'Restart' : 'Start'}
    </button>
    <button disabled={!player.running} onclick={() => player.toggle()} title={player.paused ? `${label}.resume()` : `${label}.pause()`}>
      {#if player.paused}
        <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M7 4l13 8-13 8z" /></svg> Resume
      {:else}
        <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M6 4h4v16H6zM14 4h4v16h-4z" /></svg> Pause
      {/if}
    </button>
    <button disabled={!player.running} onclick={() => player.stop()} title="{label}.stop(): stays where it is">
      <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor"><path d="M5 5h14v14H5z" /></svg> Stop
    </button>
    <button disabled={!player.running} onclick={() => player.complete()} title="{label}.complete(): jumps to the end">
      <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M5 4l10 8-10 8zM16 4h3v16h-3z" /></svg> Complete
    </button>
  </div>
  <div class="scrub">
    <input
      type="range"
      min="0"
      max="1"
      step="0.001"
      value={player.progress}
      style:--p="{player.progress * 100}%"
      oninput={(e) => player.seek(Number(e.currentTarget.value))}
      aria-label="Scrub the animation"
    />
    <span class="time"><b>{Math.round(player.progress * d)}</b> / {d} ms{#if loopText}<i>{loopText}</i>{/if}</span>
  </div>
  <div class="speed" role="radiogroup" aria-label="Playback speed (a teaching aid, not QML)">
    <span title="Slow motion is a teaching aid of this page; QML has no such property">slow-mo</span>
    {#each SPEEDS as s}
      <button role="radio" aria-checked={player.speed === s} class:sel={player.speed === s} onclick={() => (player.speed = s)}>{s}×</button>
    {/each}
    <span class="state" class:on={player.running && !player.paused} class:paused={player.paused}>
      {player.running ? (player.paused ? 'paused' : 'running') : 'stopped'}
    </span>
  </div>
</div>

<style>
  .transport {
    display: flex; flex-direction: column; gap: 8px; width: 100%;
    font: 12px var(--font); color: var(--q-text);
  }
  .btns { display: flex; gap: 5px; flex-wrap: wrap; }
  button {
    display: inline-flex; align-items: center; gap: 4px; height: 28px; padding: 0 8px; white-space: nowrap;
    font: 500 12px var(--font); color: var(--q-text); cursor: pointer;
    background: color-mix(in srgb, var(--q-text) 7%, transparent);
    border: 1px solid color-mix(in srgb, var(--q-text) 14%, transparent); border-radius: 7px;
  }
  button:hover:not(:disabled) { background: color-mix(in srgb, var(--q-text) 13%, transparent); }
  button:disabled { opacity: 0.4; cursor: default; }
  button.main { background: #41cd52; border-color: #41cd52; color: #07130a; }
  button.main:hover { background: #5bd96a; }
  .scrub { display: flex; align-items: center; gap: 10px; }
  .scrub input {
    flex: 1; -webkit-appearance: none; appearance: none; height: 18px; background: none; cursor: pointer; margin: 0;
  }
  .scrub input::-webkit-slider-runnable-track {
    height: 4px; border-radius: 2px;
    background: linear-gradient(90deg, #41cd52 var(--p), color-mix(in srgb, var(--q-text) 15%, transparent) var(--p));
  }
  .scrub input::-moz-range-track { height: 4px; border-radius: 2px; background: color-mix(in srgb, var(--q-text) 15%, transparent); }
  .scrub input::-moz-range-progress { height: 4px; border-radius: 2px; background: #41cd52; }
  .scrub input::-webkit-slider-thumb {
    -webkit-appearance: none; width: 12px; height: 12px; margin-top: -4px; border-radius: 50%; background: #41cd52;
  }
  .scrub input::-moz-range-thumb { width: 12px; height: 12px; border: none; border-radius: 50%; background: #41cd52; }
  .time { font: 11.5px var(--mono); color: var(--q-text-dim); white-space: nowrap; text-align: right; }
  .time b { color: var(--q-text); font-weight: 600; }
  .time i { font-style: normal; margin-left: 8px; color: #41cd52; }
  .speed { display: flex; align-items: center; gap: 4px; }
  .speed > span:first-child { white-space: nowrap; font-size: 11px; color: var(--q-text-dim); margin-right: 2px; cursor: help; }
  .speed button { height: 22px; padding: 0 5px; font: 11px var(--mono); }
  .speed button.sel { background: color-mix(in srgb, #41cd52 22%, transparent); border-color: #41cd52; }
  .state {
    margin-left: auto; font: 600 10.5px var(--mono); text-transform: uppercase; letter-spacing: 0.06em;
    color: var(--q-text-dim); padding: 2px 7px; border-radius: 999px;
    border: 1px solid color-mix(in srgb, var(--q-text) 14%, transparent);
  }
  .state.on { color: #41cd52; border-color: #41cd52; }
  .state.paused { color: #f5b544; border-color: #f5b544; }
</style>
