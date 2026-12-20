<script lang="ts">
  import { onMount } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import type { StageProps } from '../types';
  import { rgba } from '../util';

  // A browser approximation of MultiEffect with SVG filters: colour adjustments,
  // colorization and blur in one filter, the shadow as a blurred, tinted copy behind.
  let { values = $bindable(), stats = $bindable(), emit, preset }: StageProps = $props();

  const uid = 'me' + Math.random().toString(36).slice(2, 7);
  let hovered = $state(false);
  let open = $state(Boolean(values.dialogOpen));
  let cardOn = $state(Boolean(values.cardEnabled));
  let pulsePhase = $state(1);

  $effect(() => { open = Boolean(values.dialogOpen); });
  $effect(() => { cardOn = Boolean(values.cardEnabled); });

  const lift = $derived(preset === 'shadow' && values.hoverLift && hovered);
  const shadowY = new Tween(Number(values.shadowVerticalOffset), { duration: 200 });
  const shadowB = new Tween(Number(values.shadowBlur), { duration: 200 });
  $effect(() => {
    shadowY.target = Number(values.shadowVerticalOffset) + (lift ? 12 : 0);
    shadowB.target = lift ? 1 : Number(values.shadowBlur);
  });

  const modalT = new Tween(open ? 1 : 0, { duration: 250 });
  $effect(() => { modalT.target = open ? 1 : 0; });
  const disT = new Tween(cardOn ? 0 : 1, { duration: 300 });
  $effect(() => { disT.target = cardOn ? 0 : 1; });

  onMount(() => {
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      // SequentialAnimation on shadowOpacity: to 0.25 and back, 900 ms each way.
      if (values.pulse) {
        const p = ((t - t0) % 1800) / 1800;
        const s = 0.5 - 0.5 * Math.cos(p * Math.PI * 2);
        pulsePhase = 1 - s;
      } else pulsePhase = 1;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  });

  // Effective values for this frame.
  const fx = $derived.by(() => {
    let b = Number(values.brightness), c = Number(values.contrast), s = Number(values.saturation);
    let blur = values.blurEnabled ? Number(values.blur) : 0;
    if (preset === 'modal') { blur *= modalT.current; b *= modalT.current; }
    if (preset === 'disabled') { b *= disT.current; c *= disT.current; s *= disT.current; }
    const op = Number(values.shadowOpacity);
    return {
      b, c, s, blur,
      blurPx: blur * Number(values.blurMax) * (1 + Number(values.blurMultiplier)),
      k: Number(values.colorization),
      shadowBlurPx: shadowB.current * Number(values.blurMax),
      shadowY: shadowY.current,
      shadowOpacity: preset === 'glow' && values.pulse ? 0.25 + (op - 0.25) * pulsePhase : op,
    };
  });

  const tint = $derived(rgba(String(values.colorizationColor)));
  const lumRow = (c: number) => `${0.2126 * c} ${0.7152 * c} ${0.0722 * c} 0 0`;
  const tintMatrix = $derived(`${lumRow(tint[0])} ${lumRow(tint[1])} ${lumRow(tint[2])} 0 0 0 1 0`);

  // Mask: a data-URL SVG whose alpha is remapped like maskThresholdMin / maskSpreadAtMin.
  const maskUrl = $derived.by(() => {
    if (preset !== 'avatar' || !values.maskEnabled) return 'none';
    const t = Number(values.maskThresholdMin), w = Math.max(0.01, Number(values.maskSpreadAtMin));
    const inv = Boolean(values.maskInverted);
    const slope = inv ? -1 / w : 1 / w, icpt = inv ? 1 + t / w : -t / w;
    const shape = {
      Circle: '<circle cx="320" cy="200" r="120"/>',
      Squircle: '<rect x="200" y="80" width="240" height="240" rx="64"/>',
      Text: '<text x="320" y="200" text-anchor="middle" dominant-baseline="central" font-family="Segoe UI, Arial, sans-serif" font-weight="900" font-size="170">QUICK</text>',
      Fade: '<rect width="640" height="400" fill="url(#f)"/>',
    }[String(values.maskShape)] ?? '';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff"/><stop offset=".7" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><filter id="m" x="0" y="0" width="100%" height="100%"><feComponentTransfer><feFuncA type="linear" slope="${slope}" intercept="${icpt}"/></feComponentTransfer></filter></defs><g filter="url(#m)"><rect width="640" height="400" fill="#fff" fill-opacity="0"/><g fill="#fff">${shape}</g></g></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  });

  $effect(() => {
    const on: string[] = [];
    if (values.shadowEnabled) on.push('shadow');
    if (values.blurEnabled) on.push('blur');
    if (fx.b || fx.c || fx.s) on.push('colour');
    if (fx.k) on.push('colorize');
    if (values.maskEnabled) on.push('mask');
    stats = {
      'features on': on.join(' + ') || 'none',
      ...(values.blurEnabled ? { 'blur radius': fx.blurPx.toFixed(1) + ' px' } : {}),
      ...(values.shadowEnabled ? { 'shadow blur': fx.shadowBlurPx.toFixed(1) + ' px', shadowVerticalOffset: fx.shadowY.toFixed(1) } : {}),
      ...(preset === 'disabled' ? { 'card.enabled': String(cardOn) } : {}),
    };
  });

  function toggleCard() {
    cardOn = !cardOn;
    values.cardEnabled = cardOn;
    emit('onTapped', `card.enabled = ${cardOn}`);
  }
  function setOpen(o: boolean) {
    open = o;
    values.dialogOpen = o;
    emit('onClicked', o ? 'Open dialog' : 'Close');
  }

  const shadowTransform = $derived(`translate(${Number(values.shadowHorizontalOffset)}px, ${fx.shadowY}px) scale(${Number(values.shadowScale)})`);
</script>

<svg class="defs" width="0" height="0" aria-hidden="true">
  <filter id="{uid}-fx" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
    <feComponentTransfer result="bc">
      <feFuncR type="linear" slope={1 + fx.c} intercept={-0.5 * fx.c + fx.b} />
      <feFuncG type="linear" slope={1 + fx.c} intercept={-0.5 * fx.c + fx.b} />
      <feFuncB type="linear" slope={1 + fx.c} intercept={-0.5 * fx.c + fx.b} />
    </feComponentTransfer>
    <feColorMatrix in="bc" type="saturate" values={Math.max(0, 1 + fx.s)} result="adj" />
    <feColorMatrix in="adj" type="matrix" values={tintMatrix} result="tinted" />
    <feComposite in="tinted" in2="adj" operator="arithmetic" k1="0" k2={fx.k} k3={1 - fx.k} k4="0" result="col" />
    <feGaussianBlur in="col" stdDeviation={fx.blurPx / 2} />
  </filter>
  <filter id="{uid}-sh" x="-60%" y="-60%" width="220%" height="220%" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation={fx.shadowBlurPx / 2} result="b" />
    <feFlood flood-color={String(values.shadowColor)} flood-opacity={fx.shadowOpacity} />
    <feComposite in2="b" operator="in" />
  </filter>
</svg>

{#snippet card()}
  <div class="card">
    <div class="who">
      <span class="av">AK</span>
      <span><b>Ada King</b><small>Product designer</small></span>
    </div>
    <i class="ln" style="top:96px;width:260px"></i>
    <i class="ln" style="top:116px;width:190px"></i>
    <span class="follow">Follow</span>
  </div>
{/snippet}

{#snippet photo()}
  <div class="photo"><i class="sun"></i><i class="hill1"></i><i class="hill2"></i></div>
{/snippet}

{#snippet tile()}
  <div class="tile">Qt</div>
{/snippet}

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="stage" class:light={preset === 'shadow' || preset === 'disabled'} class:dark={preset === 'glow'} onclick={preset === 'disabled' ? toggleCard : undefined}>
  {#if preset === 'shadow' || preset === 'glow'}
    {@const box = preset === 'shadow' ? { x: 170, y: 110, w: 300, h: 180 } : { x: 245, y: 125, w: 150, h: 150 }}
    <div class="item" style:left="{box.x}px" style:top="{box.y}px" style:width="{box.w}px" style:height="{box.h}px"
      role="presentation" onpointerenter={() => { hovered = true; if (preset === 'shadow') emit('hovered', 'true'); }} onpointerleave={() => { hovered = false; if (preset === 'shadow') emit('hovered', 'false'); }}>
      {#if values.shadowEnabled}
        <div class="clip" class:noclip={values.autoPaddingEnabled}>
          <div class="layer" style:transform={shadowTransform} style:filter="url(#{uid}-sh)">
            {#if preset === 'shadow'}{@render card()}{:else}{@render tile()}{/if}
          </div>
        </div>
      {/if}
      <div class="layer">{#if preset === 'shadow'}{@render card()}{:else}{@render tile()}{/if}</div>
    </div>
  {:else if preset === 'disabled'}
    <div class="item" style:left="170px" style:top="110px" style:width="300px" style:height="180px" style:filter="url(#{uid}-fx)">
      {@render card()}
    </div>
    <div class="note">tap anywhere to toggle <code>card.enabled</code></div>
  {:else if preset === 'modal'}
    <div class="full" style:filter="url(#{uid}-fx)">{@render photo()}</div>
    {#if open}
      <div class="dialog">
        <b>Delete 3 photos?</b>
        <span>This can't be undone.</span>
        <button onclick={() => setOpen(false)}>Close</button>
      </div>
    {/if}
    <button class="opener" onclick={() => setOpen(true)}>Open dialog</button>
  {:else}
    <div class="full" style:filter="url(#{uid}-fx)" style:mask-image={maskUrl} style:-webkit-mask-image={maskUrl}>{@render photo()}</div>
  {/if}
</div>


<style>
  .defs { position: absolute; }
  .stage { position: relative; width: 640px; height: 400px; background: #16191e; overflow: hidden; font-family: 'Segoe UI', system-ui, sans-serif; }
  .stage.light { background: #eef1f5; }
  .stage.dark { background: #0d1014; }
  .item { position: absolute; }
  .clip { position: absolute; inset: 0; overflow: hidden; border-radius: 0; }
  .clip.noclip { overflow: visible; }
  .layer { position: absolute; inset: 0; transform-origin: 50% 50%; }
  .full { position: absolute; inset: 0; mask-size: 640px 400px; -webkit-mask-size: 640px 400px; mask-repeat: no-repeat; }

  .card { position: absolute; inset: 0; background: #fff; border-radius: 18px; }
  .who { position: absolute; left: 20px; top: 20px; display: flex; gap: 14px; align-items: flex-start; }
  .who > span:last-child { display: flex; flex-direction: column; gap: 2px; }
  .av { width: 56px; height: 56px; border-radius: 50%; background: #41cd52; color: #fff; font-weight: 700; font-size: 20px; display: grid; place-items: center; }
  .who b { color: #1d2530; font-size: 20px; line-height: 1.25; }
  .who small { color: #6b7685; font-size: 14px; }
  .ln { position: absolute; left: 20px; height: 10px; border-radius: 5px; background: #e6e9ee; }
  .follow { position: absolute; left: 20px; top: 140px; width: 96px; height: 26px; border-radius: 13px; background: #41cd52; color: #fff; font-size: 13px; font-weight: 700; display: grid; place-items: center; }

  .tile {
    position: absolute; inset: 0; border-radius: 36px; border: 1px solid #3a4452;
    background: linear-gradient(#2b3340, #161b22); color: #fff; font-size: 56px; font-weight: 700; display: grid; place-items: center;
  }
  .photo { position: absolute; inset: 0; background: linear-gradient(#ff9a62, #7b4bd6); overflow: hidden; }
  .photo i { position: absolute; border-radius: 50%; }
  .sun { left: 400px; top: 40px; width: 150px; height: 150px; background: #ffd36b; }
  .hill1 { left: -120px; top: 230px; width: 520px; height: 520px; background: #2f6b4f; }
  .hill2 { left: 260px; top: 280px; width: 560px; height: 560px; background: #24563f; }

  .dialog {
    position: absolute; left: 160px; top: 115px; width: 320px; height: 170px; border-radius: 16px; background: #fff;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
  }
  .dialog b { font-size: 22px; color: #1d2530; }
  .dialog span { font-size: 15px; color: #6b7685; }
  .dialog button, .opener { font: 500 14px 'Segoe UI', system-ui, sans-serif; padding: 6px 14px; border-radius: 6px; border: 1px solid #c8ced6; background: #f2f4f7; color: #1d2530; cursor: pointer; }
  .opener { position: absolute; left: 16px; bottom: 16px; }
  .note { position: absolute; left: 0; right: 0; bottom: 18px; text-align: center; font-size: 13px; color: #8b93a0; pointer-events: none; }
  .note code { font-size: 12px; }
</style>
