<script lang="ts">
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  const title = $derived(String(values.title ?? ''));
  const padding = $derived(Math.max(0, Number(values.padding ?? 12)));
  const spacing = $derived(Math.max(0, Number(values.spacing ?? 6)));
  const enabled = $derived(values.enabled !== false);
  const checkable = $derived(Boolean(values.checkableTitle));
  const border = $derived(
    values['palette.mid'] && String(values['palette.mid']).toLowerCase() !== '#bdbebf' ? String(values['palette.mid']) : undefined,
  );

  let titleOn = $state(true);
  let choice = $state(0);
  const contentEnabled = $derived(enabled && (!checkable || titleOn));

  let labelH = $state(0);
  let labelW = $state(0);
  let contentW = $state(0);
  let contentH = $state(0);
  // Qt (Basic): topPadding = padding + (label ? implicitLabelHeight + spacing : 0)
  const hasLabel = $derived(title.length > 0 || checkable);
  const topPadding = $derived(padding + (hasLabel ? Math.round(labelH) + spacing : 0));
  const implicitWidth = $derived(Math.round(Math.max(contentW + 2 * padding, hasLabel ? labelW + 2 * padding : 0)));
  const implicitHeight = $derived(Math.round(topPadding + contentH + padding));

  let lastTitle = '';
  $effect(() => {
    if (lastTitle && title !== lastTitle) emit('titleChanged', `title: ${JSON.stringify(title)}`);
    lastTitle = title;
  });
  function toggleTitle() {
    if (!enabled) return;
    titleOn = !titleOn;
    emit('toggled', `titleBox.checked: ${titleOn}`);
  }
  const options = ['Daily', 'Weekly', 'Monthly'];
</script>

<div class="qt-groupbox-wrap">
  <div
    class="qt-groupbox"
    class:disabled={!enabled}
    style:width="{implicitWidth}px"
    style:height="{implicitHeight}px"
    style:--frame-border={border}
    style:--label-h="{labelH}px"
    style:--spacing="{spacing}px"
  >
    <span class="bg" data-part="background" style:top="{hasLabel ? labelH + spacing : 0}px"></span>
    {#if hasLabel}
      <div class="label" data-part="label" style:left="{padding}px" bind:clientHeight={labelH} bind:clientWidth={labelW}>
        {#if checkable}
          <button type="button" class="title-check" class:on={titleOn} disabled={!enabled} onclick={toggleTitle} aria-pressed={titleOn}>
            <span class="tick">{#if titleOn}<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>{/if}</span>
            {title}
          </button>
        {:else}
          <span class="title">{title}</span>
        {/if}
      </div>
    {/if}
    <div
      class="content"
      class:off={!contentEnabled}
      data-part="contentItem"
      style:left="{padding}px"
      style:top="{topPadding}px"
      style:width="{contentW}px"
      style:height="{contentH}px"
    >
      <div class="column" bind:clientWidth={contentW} bind:clientHeight={contentH}>
        {#each options as opt, i}
          <label class="opt">
            <input type="radio" name="gb-freq" checked={choice === i} disabled={!contentEnabled} onchange={() => (choice = i)} />
            <span>{opt}</span>
          </label>
        {/each}
      </div>
    </div>
  </div>
  <div class="readout">
    <span>topPadding {topPadding} = padding {padding}{hasLabel ? ` + label ${Math.round(labelH)} + spacing ${spacing}` : ''}</span>
  </div>
</div>
