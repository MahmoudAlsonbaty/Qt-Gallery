<script lang="ts">
  interface Item {
    name: string;
    category: string;
    href: string | null;
    summary: string;
    props: string[];
  }
  let { items }: { items: Item[] } = $props();

  let open = $state(false);
  let query = $state('');
  let active = $state(0);
  let input: HTMLInputElement | undefined = $state();
  let dialog: HTMLDialogElement;

  // Score: name prefix > name contains > property name > summary.
  const results = $derived.by(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.filter((i) => i.href).concat(items.filter((i) => !i.href)).slice(0, 12);
    return items
      .map((i) => {
        const n = i.name.toLowerCase();
        let score = 0;
        let hit = '';
        if (n.startsWith(q)) score = 100 - n.length;
        else if (n.includes(q)) score = 60;
        else {
          const p = i.props.find((p) => p.toLowerCase().includes(q));
          if (p) { score = 40; hit = p; }
          else if (i.summary.toLowerCase().includes(q)) score = 20;
        }
        if (i.href) score += 5;
        return { ...i, score, hit };
      })
      .filter((i) => i.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);
  });

  $effect(() => {
    void query;
    active = 0;
  });

  function show() {
    open = true;
    dialog.showModal();
    query = '';
    setTimeout(() => input?.focus());
  }
  function hide() {
    open = false;
    dialog.close();
  }
  function go(i: { href: string | null }) {
    if (i.href) location.href = i.href;
  }

  function onKey(e: KeyboardEvent) {
    if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !open && !(e.target as HTMLElement).closest('input,textarea'))) {
      e.preventDefault();
      open ? hide() : show();
    }
  }
  function nav(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(active + 1, results.length - 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(active - 1, 0); }
    else if (e.key === 'Enter' && results[active]) go(results[active]);
  }
</script>

<svelte:window onkeydown={onKey} />

<button class="trigger" onclick={show}>
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
  <span>Search components…</span>
  <kbd>Ctrl K</kbd>
</button>

<dialog bind:this={dialog} onclose={() => (open = false)} onclick={(e) => e.target === dialog && hide()}>
  <div class="box">
    <div class="field">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
      <input bind:this={input} bind:value={query} onkeydown={nav} placeholder="Component or property, e.g. Slider, stepSize, highlight" aria-label="Search" />
      <kbd>Esc</kbd>
    </div>
    <ul>
      {#each results as r, i}
        <li>
          <button class:active={i === active} class:dim={!r.href} onmouseenter={() => (active = i)} onclick={() => go(r)}>
            <span class="name">{r.name}</span>
            {#if r.hit}<code>{r.hit}</code>{/if}
            <span class="cat">{r.href ? r.category : 'soon'}</span>
          </button>
        </li>
      {:else}
        <li class="none">No match for “{query}”</li>
      {/each}
    </ul>
  </div>
</dialog>

<style>
  .trigger {
    display: flex; align-items: center; gap: 9px; width: 100%;
    padding: 8px 10px; border-radius: 10px; cursor: pointer;
    font: 13px var(--font); color: var(--text-3);
    background: rgba(255,255,255,.035); border: 1px solid var(--line);
    transition: border-color 0.15s, color 0.15s;
  }
  .trigger:hover { border-color: var(--line-2); color: var(--text-2); }
  .trigger span { flex: 1; text-align: left; }
  dialog {
    padding: 0; border: none; background: none; width: min(620px, 92vw); margin-top: 12vh; color: var(--text);
  }
  dialog::backdrop { background: rgba(3, 5, 8, 0.6); backdrop-filter: blur(4px); }
  .box {
    background: var(--panel-solid); border: 1px solid var(--line-2); border-radius: 16px;
    box-shadow: 0 40px 100px -20px rgba(0,0,0,.8); overflow: hidden;
    animation: pop 0.18s var(--ease);
  }
  @keyframes pop { from { opacity: 0; transform: scale(.97) translateY(-6px); } }
  .field { display: flex; align-items: center; gap: 12px; padding: 14px 18px; border-bottom: 1px solid var(--line); color: var(--text-3); }
  .field input { flex: 1; background: none; border: none; outline: none; font: 16px var(--font); color: var(--text); }
  ul { list-style: none; margin: 0; padding: 8px; max-height: 420px; overflow-y: auto; }
  li button {
    display: flex; align-items: center; gap: 10px; width: 100%; padding: 10px 12px; border-radius: 9px;
    background: none; border: none; cursor: pointer; font: 14px var(--font); color: var(--text-2); text-align: left;
  }
  li button.active { background: rgba(65,205,82,.1); color: var(--text); }
  li button.dim { opacity: 0.45; cursor: default; }
  .name { font-weight: 500; }
  code { font: 11.5px var(--mono); color: #b8a965; }
  .cat { margin-left: auto; font-size: 12px; color: var(--text-3); }
  .none { padding: 18px; color: var(--text-3); font-size: 14px; }
</style>
