<script lang="ts">
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  const model = ['Apple', 'Banana', 'Cherry', 'Mango', 'Orange'];

  const enabled = $derived(values.enabled !== false);
  const editable = $derived(Boolean(values.editable));
  const flat = $derived(Boolean(values.flat));
  const current = $derived(Math.min(model.length - 1, Math.max(-1, Number(values.currentIndex ?? 0))));
  const displayText = $derived(String(values.displayText ?? '') || (current >= 0 ? model[current] : ''));

  let open = $state(false);
  let highlighted = $state(-1);
  let editText = $state('');
  let root: HTMLDivElement;

  $effect(() => {
    editText = current >= 0 ? model[current] : '';
  });

  function toggle() {
    if (!enabled) return;
    open = !open;
    highlighted = current;
  }
  function activate(i: number) {
    open = false;
    if (i !== current) values.currentIndex = i;
    emit('activated', `index: ${i}`);
  }
  function hover(i: number) {
    if (highlighted === i) return;
    highlighted = i;
    emit('highlighted', `index: ${i}`);
  }
  function key(e: KeyboardEvent) {
    if (!enabled) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const d = e.key === 'ArrowDown' ? 1 : -1;
      if (open) return hover(Math.min(model.length - 1, Math.max(0, highlighted + d)));
      // Closed: the arrow keys change currentIndex directly and emit activated.
      const n = Math.min(model.length - 1, Math.max(0, current + d));
      if (n !== current) activate(n);
    } else if (e.key === 'Enter' || (e.key === ' ' && !editable)) {
      e.preventDefault();
      if (open && highlighted >= 0) return activate(highlighted);
      if (editable && e.key === 'Enter') return accept();
      toggle();
    } else if (e.key === 'Escape') {
      open = false;
    }
  }
  function accept() {
    // An editable ComboBox looks the typed text up in the model; find() gives -1 if it isn't there.
    const i = model.findIndex((m) => m.toLowerCase() === editText.trim().toLowerCase());
    emit('accepted', `editText: ${JSON.stringify(editText)}`);
    if (i >= 0 && i !== current) activate(i);
  }
  function outside(e: PointerEvent) {
    if (open && !root.contains(e.target as Node)) open = false;
  }
</script>

<svelte:window onpointerdown={outside} />

<div class="qt-combo-wrap">
  <div
    class="qt-combo"
    class:flat
    class:open
    class:editable
    class:disabled={!enabled}
    bind:this={root}
    role="combobox"
    aria-expanded={open}
    aria-controls="qt-combo-popup"
    tabindex={editable || !enabled ? -1 : 0}
    onkeydown={key}
  >
    <span class="bg" data-part="background"></span>
    {#if editable}
      <input class="content edit" data-part="contentItem" bind:value={editText} disabled={!enabled} spellcheck="false" onkeydown={key} />
    {:else}
      <button type="button" class="content" data-part="contentItem" tabindex="-1" onclick={toggle}>{displayText}</button>
    {/if}
    <button type="button" class="indicator" data-part="indicator" tabindex="-1" aria-label="Open" onclick={toggle}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5" /></svg>
    </button>
    {#if open}
      <ul class="popup" id="qt-combo-popup" data-part="popup" role="listbox">
        {#each model as item, i}
          <li
            class="delegate"
            class:current={i === current}
            class:hl={i === highlighted}
            role="option"
            aria-selected={i === current}
            onpointerenter={() => hover(i)}
            onclick={() => activate(i)}
            onkeydown={() => {}}
          >{item}</li>
        {/each}
      </ul>
    {/if}
  </div>
  <span class="readout">currentIndex {current} · currentText {JSON.stringify(current >= 0 ? model[current] : '')}{editable ? ` · editText ${JSON.stringify(editText)}` : ''}</span>
</div>
