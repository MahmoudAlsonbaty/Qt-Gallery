<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import { prefs, initPrefs } from '../lib/prefs.svelte';
  import CodeView from '../playground/CodeView.svelte';

  let { title, code, children }: { title: string; code: string; children: Snippet } = $props();
  onMount(initPrefs);
</script>

<figure class="recipe">
  <figcaption>
    <span class="tag">Recipe</span>
    {title}
  </figcaption>
  <div class="grid">
    <div class="demo qt-stage" data-qt-style={prefs.style} data-qt-theme={prefs.dark ? 'dark' : 'light'}>
      {@render children()}
    </div>
    <div class="src"><CodeView {code} flash={false} label={title} /></div>
  </div>
</figure>

<style>
  .recipe {
    margin: 22px 0; border: 1px solid var(--line); border-radius: var(--radius); overflow: hidden;
    background: var(--panel);
  }
  figcaption {
    display: flex; align-items: center; gap: 10px; padding: 11px 16px;
    font-size: 14px; font-weight: 600; color: var(--text); border-bottom: 1px solid var(--line);
  }
  .tag {
    font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.08em;
    color: var(--violet); background: rgba(165,139,255,.1); border: 1px solid rgba(165,139,255,.25);
    border-radius: 999px; padding: 2px 8px;
  }
  .grid { display: grid; grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr); }
  .demo {
    display: grid; place-items: center; padding: 32px 20px; min-height: 220px;
    background: var(--q-window); transition: background 0.3s;
  }
  .src { background: #0a0e13; border-left: 1px solid var(--line); min-width: 0; }
  @media (max-width: 760px) { .grid { grid-template-columns: 1fr; } .src { border-left: none; border-top: 1px solid var(--line); } }
</style>
