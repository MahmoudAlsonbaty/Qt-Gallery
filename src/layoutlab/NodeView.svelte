<script lang="ts">
  import Self from './NodeView.svelte';
  import { isContainer, isLayout, isPositioner, type LNode } from './kinds';
  import type { GeoMap } from './engine';

  let {
    node,
    geo,
    selected,
    hovered,
    guides,
    onselect,
    onhover,
  }: {
    node: LNode;
    geo: GeoMap;
    selected: number;
    hovered: number | null;
    guides: boolean;
    onselect: (uid: number) => void;
    onhover: (uid: number | null) => void;
  } = $props();

  const g = $derived(geo.get(node.uid));
  const P = $derived(node.props);
  const container = $derived(isContainer(node.kind));
  const w = $derived(Math.max(0, g?.w ?? 0));
  const h = $derived(Math.max(0, g?.h ?? 0));
  const value = $derived(Math.max(0, Math.min(1, Number(P.value ?? 0))));
</script>

{#if g && !g.hidden}
  <div
    class="ln k-{node.kind}"
    class:container
    class:sel={selected === node.uid}
    class:hov={hovered === node.uid && selected !== node.uid}
    class:empty={w === 0 || h === 0}
    style:left="{g.x}px"
    style:top="{g.y}px"
    style:width="{w}px"
    style:height="{h}px"
    role="button"
    tabindex="-1"
    aria-label="{node.id} ({node.kind})"
    onclick={(e) => {
      e.stopPropagation();
      onselect(node.uid);
    }}
    onkeydown={() => {}}
    onpointerover={(e) => {
      e.stopPropagation();
      onhover(node.uid);
    }}
    onpointerleave={() => onhover(null)}
  >
    {#if guides && container}
      <div class="guides" aria-hidden="true">
        {#if g.pad && (g.pad.l || g.pad.t || g.pad.r || g.pad.b)}
          <span class="pad" style:border-width="{g.pad.t}px {g.pad.r}px {g.pad.b}px {g.pad.l}px"></span>
        {/if}
        {#each g.cells ?? [] as c}
          <span class="cell" style:left="{c.x}px" style:top="{c.y}px" style:width="{Math.max(0, c.w)}px" style:height="{Math.max(0, c.h)}px"></span>
        {/each}
        {#each g.gaps ?? [] as c}
          <span class="gap" class:vert={c.w < c.h} style:left="{c.x}px" style:top="{c.y}px" style:width="{c.w}px" style:height="{c.h}px">
            {#if (c.w >= c.h ? c.w : c.h) >= 8}<i>{Math.round(c.w < c.h ? c.w : c.h)}</i>{/if}
          </span>
        {/each}
        {#if g.lines?.length}
          <svg class="lines" width={Math.max(1, w)} height={Math.max(1, h)}>
            {#each g.lines as l}
              <line x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} class={l.kind} />
              {#if l.kind === 'margin'}
                <circle cx={l.x1} cy={l.y1} r="2.5" />
              {/if}
              {#if l.label}
                <text x={(l.x1 + l.x2) / 2} y={(l.y1 + l.y2) / 2 - 4}>{l.label}</text>
              {/if}
            {/each}
          </svg>
        {/if}
      </div>
    {/if}

    {#if node.kind === 'Rectangle'}
      <span class="rect" style:background={String(P.color)} style:border-radius="{Number(P.radius ?? 0)}px">
        {#if w >= 44 && h >= 18}<b>{node.id}</b>{/if}
      </span>
    {:else if node.kind === 'Item'}
      <span class="item">{#if w >= 40 && h >= 16}<b>{node.id}</b>{/if}</span>
    {:else if node.kind === 'Label'}
      <span class="label">{P.text}</span>
    {:else if node.kind === 'Button'}
      <span class="button"><span>{P.text}</span></span>
    {:else if node.kind === 'TextField'}
      <span class="field"><span>{P.placeholderText}</span></span>
    {:else if node.kind === 'Slider'}
      <span class="slider">
        <span class="track"><span class="fill" style:width="{value * 100}%"></span></span>
        <span class="handle" style:left="calc(6px + {value} * (100% - 40px))"></span>
      </span>
    {:else if node.kind === 'CheckBox'}
      <span class="check"><span class="box"></span><span>{P.text}</span></span>
    {:else if (isLayout(node.kind) || isPositioner(node.kind)) && node.children.length === 0}
      <span class="hint">empty {node.kind}</span>
    {/if}

    {#each node.children as child (child.uid)}
      <Self node={child} {geo} {selected} {hovered} {guides} {onselect} {onhover} />
    {/each}

    {#if selected === node.uid}
      <span class="size" class:below={g.y < 22}>{Math.round(g.w)} × {Math.round(g.h)}</span>
    {/if}
  </div>
{/if}

<style>
  .ln {
    position: absolute;
    box-sizing: border-box;
    cursor: pointer;
    transition: left 0.16s var(--ease), top 0.16s var(--ease), width 0.16s var(--ease), height 0.16s var(--ease);
  }
  :global(.no-anim) .ln { transition: none; }
  .ln.container { outline: 1px dashed color-mix(in srgb, var(--q-text) 22%, transparent); outline-offset: 0; }
  .ln.hov { outline: 1.5px solid rgba(90, 168, 255, 0.85); outline-offset: 1px; z-index: 2; }
  .ln.sel { outline: 2px solid #41cd52; outline-offset: 1px; z-index: 3; }
  .ln.empty.sel, .ln.empty.hov { outline-offset: 3px; }

  .guides { position: absolute; inset: 0; pointer-events: none; }
  .cell { position: absolute; box-sizing: border-box; border: 1px dashed rgba(90, 168, 255, 0.7); background: rgba(90, 168, 255, 0.06); }
  .gap {
    position: absolute; display: grid; place-items: center;
    background: repeating-linear-gradient(45deg, rgba(255, 122, 182, 0.45) 0 2px, rgba(255, 122, 182, 0.12) 2px 6px);
  }
  .gap i { font: 600 9.5px var(--mono); font-style: normal; color: #ff7ab6; background: var(--q-window); padding: 0 2px; border-radius: 3px; line-height: 1.2; }
  .pad { position: absolute; inset: 0; box-sizing: border-box; border-style: solid; border-color: rgba(65, 205, 82, 0.22); }
  .lines { position: absolute; left: 0; top: 0; overflow: visible; }
  .lines line { stroke: #f5b544; stroke-width: 1.5; }
  .lines line.center { stroke-dasharray: 4 3; }
  .lines circle { fill: #f5b544; }
  .lines text { font: 600 10px var(--mono); fill: #f5b544; text-anchor: middle; }

  .rect { position: absolute; inset: 0; display: grid; place-items: center; overflow: hidden; }
  .rect b, .item b { font: 600 10.5px var(--mono); color: rgba(0, 0, 0, 0.55); white-space: nowrap; }
  .item { position: absolute; inset: 0; display: grid; place-items: center; border: 1px dashed color-mix(in srgb, var(--q-text) 35%, transparent); }
  .item b { color: var(--q-text-dim); }
  .ln { font-size: var(--lab-font, 14px); }
  .label { position: absolute; left: 0; top: 0; white-space: nowrap; color: var(--q-text); line-height: 1.2; }
  .button {
    position: absolute; inset: 0; display: grid; place-items: center; overflow: hidden;
    background: var(--q-btn); color: var(--q-text); border-radius: min(var(--q-radius), 20px);
    border: 1px solid var(--q-btn-border, transparent);
  }
  .button span, .check span:last-child { white-space: nowrap; }
  /* Material buttons have 6 px insets above and below the visible shape. */
  :global(.qt-stage[data-qt-style='Material']) .button { inset: 6px 0; }
  .field {
    position: absolute; inset: 0; display: flex; align-items: center; padding: 0 10px; overflow: hidden; box-sizing: border-box;
    background: var(--q-window); border: 1px solid var(--q-text-dim); border-radius: min(var(--q-radius), 4px); color: var(--q-text-dim);
  }
  .field span { white-space: nowrap; }
  .slider { position: absolute; inset: 0; }
  .track { position: absolute; left: 6px; right: 6px; top: calc(50% - 2px); height: 4px; background: var(--q-track); border-radius: 2px; overflow: hidden; }
  .fill { position: absolute; left: 0; top: 0; bottom: 0; background: var(--q-fill); }
  .handle {
    position: absolute; top: 50%; transform: translateY(-50%); height: min(28px, 100%); aspect-ratio: 1; border-radius: 50%;
    background: var(--q-handle); border: 1px solid var(--q-handle-border); box-sizing: border-box;
  }
  .check { position: absolute; inset: 0; display: flex; align-items: center; gap: 6px; padding: 0 6px; overflow: hidden; color: var(--q-text); }
  .box { flex: none; height: min(24px, calc(100% - 4px)); aspect-ratio: 1; box-sizing: border-box; border: 1px solid var(--q-text-dim); border-radius: min(var(--q-radius), 4px); background: var(--q-window); }
  .hint { position: absolute; left: 6px; top: 4px; font: 500 11px var(--font); color: var(--q-text-dim); white-space: nowrap; }

  .size {
    position: absolute; left: -2px; top: -21px; z-index: 5;
    font: 600 10.5px var(--mono); color: #07130a; background: #41cd52; padding: 1px 5px; border-radius: 4px; white-space: nowrap;
    pointer-events: none;
  }
  .size.below { top: auto; bottom: -21px; }
</style>
