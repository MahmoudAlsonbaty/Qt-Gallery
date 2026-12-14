<script lang="ts">
  import type { Values } from '../lib/types';

  let {
    values = $bindable(),
    emit = () => {},
  }: { values: Values; emit?: (signal: string, args?: string) => void } = $props();

  const enabled = $derived(values.enabled !== false);
  const readOnly = $derived(Boolean(values.readOnly));
  const echoMode = $derived(String(values.echoMode ?? 'Normal'));
  const maxLen = $derived(Number(values.maximumLength ?? 32767));
  const align = $derived(String(values.horizontalAlignment ?? 'AlignLeft'));
  const digitsOnly = $derived(Boolean(values.intValidator));
  const fontPx = $derived(Number(values['font.pixelSize'] ?? 14));
  const text = $derived(String(values.text ?? ''));
  let focused = $state(false);
  let editingNow = $state(false);

  // PasswordEchoOnEdit shows the text while you type, and dots once focus leaves.
  const masked = $derived(echoMode === 'Password' || (echoMode === 'PasswordEchoOnEdit' && !focused));
  // IntValidator rejects non-digits as you type, and acceptableInput is false for an empty field.
  const acceptable = $derived(!digitsOnly || /^-?\d+$/.test(text));
  const textAlign = $derived(align === 'AlignHCenter' ? 'center' : align === 'AlignRight' ? 'right' : 'left');

  function input(e: Event) {
    const t = e.currentTarget as HTMLInputElement;
    let v = t.value;
    if (digitsOnly) v = v.replace(/(?!^-)[^\d]/g, '');
    v = v.slice(0, maxLen);
    if (t.value !== v) t.value = v;
    if (v === text) return;
    values.text = v;
    editingNow = true;
    emit('textEdited', `text: ${JSON.stringify(v)}`);
  }
  function keydown(e: KeyboardEvent) {
    if (e.key !== 'Enter') return;
    if (!acceptable) return; // accepted and editingFinished need acceptableInput
    emit('accepted');
    emit('editingFinished');
    editingNow = false;
  }
  function blur() {
    focused = false;
    if (editingNow && acceptable) emit('editingFinished');
    editingNow = false;
  }
</script>

<div class="qt-field-wrap">
  <label class="qt-textfield" class:focused class:disabled={!enabled} class:readonly={readOnly} class:invalid={!acceptable} style:width="{Number(values.width ?? 200)}px">
    <span class="bg" data-part="background"></span>
    <input
      data-part="contentItem"
      class="input"
      type={masked ? 'password' : 'text'}
      class:noecho={echoMode === 'NoEcho'}
      value={text}
      placeholder={String(values.placeholderText ?? '')}
      readonly={readOnly}
      disabled={!enabled}
      spellcheck="false"
      autocomplete="off"
      style:text-align={textAlign}
      style:font-size="{fontPx}px"
      oninput={input}
      onkeydown={keydown}
      onfocus={() => (focused = true)}
      onblur={blur}
    />
  </label>
  <span class="readout">
    text {JSON.stringify(text)} · length {text.length}{digitsOnly ? ` · acceptableInput ${acceptable}` : ''}
  </span>
</div>
