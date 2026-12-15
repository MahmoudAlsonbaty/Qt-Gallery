<script lang="ts">
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  const enabled = $derived(values.enabled !== false);
  const readOnly = $derived(Boolean(values.readOnly));
  const selectByMouse = $derived(values.selectByMouse !== false);
  const wrapMode = $derived(String(values.wrapMode ?? 'NoWrap'));
  const textFormat = $derived(String(values.textFormat ?? 'AutoText'));
  const align = $derived(String(values.horizontalAlignment ?? 'AlignLeft'));
  const fontPx = $derived(Number(values['font.pixelSize'] ?? 14));
  const width = $derived(Number(values.width ?? 280));
  const fixedHeight = $derived(Number(values.height ?? 0));
  const text = $derived(String(values.text ?? ''));

  // AutoText only renders rich text when the text looks like HTML (Qt::mightBeRichText).
  const looksRich = $derived(/<[a-z][\s\S]*>/i.test(text));
  const mode = $derived(
    textFormat === 'MarkdownText' ? 'markdown' : textFormat === 'RichText' || (textFormat === 'AutoText' && looksRich) ? 'rich' : 'plain',
  );

  const textAlign = $derived(
    align === 'AlignHCenter' ? 'center' : align === 'AlignRight' ? 'right' : align === 'AlignJustify' ? 'justify' : 'left',
  );
  const wrapCss = $derived(
    wrapMode === 'NoWrap'
      ? 'white-space: pre; overflow-wrap: normal; word-break: normal'
      : wrapMode === 'WrapAnywhere'
        ? 'white-space: pre-wrap; word-break: break-all'
        : wrapMode === 'Wrap'
          ? 'white-space: pre-wrap; overflow-wrap: anywhere'
          : 'white-space: pre-wrap; overflow-wrap: normal; word-break: normal',
  );

  let ta = $state<HTMLTextAreaElement>();
  let rendered = $state<HTMLDivElement>();
  let focused = $state(false);
  let cursor = $state(0);
  let lineCount = $state(1);
  let contentH = $state(0);
  let contentW = $state(0);
  let boxW = $state(0);
  let edited = false;

  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function inline(s: string) {
    return esc(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
      .replace(/\*([^*]+)\*/g, '<i>$1</i>')
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');
  }
  /** A small CommonMark subset: headings, lists, emphasis, code and links. */
  function markdown(src: string) {
    const out: string[] = [];
    let list = false;
    for (const line of src.split('\n')) {
      const h = line.match(/^(#{1,3})\s+(.*)$/);
      const li = line.match(/^\s*[-*]\s+(.*)$/);
      if (li) {
        if (!list) out.push('<ul>');
        list = true;
        out.push(`<li>${inline(li[1])}</li>`);
        continue;
      }
      if (list) out.push('</ul>');
      list = false;
      if (h) out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`);
      else if (line.trim()) out.push(`<p>${inline(line)}</p>`);
    }
    if (list) out.push('</ul>');
    return out.join('');
  }
  /** Qt's rich text is a limited HTML subset with no scripts; drop anything active. */
  function sanitize(html: string) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('script,style,iframe,object,embed,link,meta').forEach((n) => n.remove());
    doc.querySelectorAll('*').forEach((n) => {
      for (const a of [...n.attributes]) {
        if (a.name.startsWith('on') || (a.name === 'href' && /^\s*javascript:/i.test(a.value))) n.removeAttribute(a.name);
      }
    });
    return doc.body.innerHTML.replace(/\n/g, '<br>');
  }
  const html = $derived(mode === 'markdown' ? markdown(text) : mode === 'rich' && typeof DOMParser !== 'undefined' ? sanitize(text) : '');

  function measure() {
    const el = mode === 'plain' ? ta : rendered;
    if (!el) return;
    if (mode === 'plain' && ta) {
      ta.style.height = '0px';
      contentH = ta.scrollHeight;
      ta.style.height = '';
      contentW = ta.scrollWidth;
      const lh = parseFloat(getComputedStyle(ta).lineHeight) || fontPx * 1.3;
      const pad = parseFloat(getComputedStyle(ta).paddingTop) * 2;
      lineCount = Math.max(1, Math.round((contentH - pad) / lh));
    } else if (rendered) {
      contentH = rendered.scrollHeight;
      contentW = rendered.scrollWidth;
      lineCount = Math.max(1, text.split('\n').length);
    }
  }
  $effect(() => {
    void text; void wrapMode; void fontPx; void width; void mode; void html; void align;
    requestAnimationFrame(measure);
  });

  function input(e: Event) {
    const t = e.currentTarget as HTMLTextAreaElement;
    values.text = t.value;
    emit('textChanged', `length: ${t.value.length}`);
    cursor = t.selectionStart;
    edited = true;
    measure();
  }
  function select() {
    if (ta) cursor = ta.selectionStart;
  }
  function blur() {
    focused = false;
    if (edited) emit('editingFinished');
    edited = false;
  }
  function link(e: MouseEvent) {
    const a = (e.target as HTMLElement).closest('a');
    if (!a) return;
    e.preventDefault();
    emit('linkActivated', `link: ${JSON.stringify(a.getAttribute('href') ?? '')}`);
  }

  const overflowY = $derived(fixedHeight > 0 && contentH > fixedHeight + 1);
  const overflowX = $derived(contentW > boxW + 1);
</script>

<div class="qt-textarea-wrap">
  <div
    class="qt-textarea"
    class:focused
    class:disabled={!enabled}
    class:readonly={readOnly}
    class:fixed={fixedHeight > 0}
    class:noselect={!selectByMouse}
    style:width="{width}px"
    style:height={fixedHeight > 0 ? `${fixedHeight}px` : undefined}
    bind:clientWidth={boxW}
  >
    <span class="bg" data-part="background"></span>
    {#if mode === 'plain'}
      <textarea
        bind:this={ta}
        class="area"
        value={text}
        placeholder={String(values.placeholderText ?? '')}
        readonly={readOnly}
        disabled={!enabled}
        spellcheck="false"
        rows="1"
        style="{wrapCss}; text-align: {textAlign}; font-size: {fontPx}px; height: {fixedHeight > 0 ? '100%' : `${contentH}px`}"
        oninput={input}
        onkeyup={select}
        onclick={select}
        onfocus={() => (focused = true)}
        onblur={blur}
      ></textarea>
    {:else}
      <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
      <div
        bind:this={rendered}
        class="area rendered"
        style="{wrapCss}; text-align: {textAlign}; font-size: {fontPx}px"
        onclick={link}
      >
        {#if text}{@html html}{:else}<span class="ph">{values.placeholderText}</span>{/if}
      </div>
    {/if}
    {#if overflowY}<span class="spill y">↓ text continues: wrap it in a ScrollView</span>{/if}
    {#if overflowX && wrapMode === 'NoWrap'}<span class="spill x">→</span>{/if}
  </div>
  <div class="readout">
    <span>lineCount {lineCount}</span>
    <span>length {text.length}</span>
    {#if mode === 'plain'}<span>cursorPosition {cursor}</span>{:else}<span>rendered as {mode === 'rich' ? 'RichText' : 'MarkdownText'} · edit `text` in the panel</span>{/if}
  </div>
</div>
