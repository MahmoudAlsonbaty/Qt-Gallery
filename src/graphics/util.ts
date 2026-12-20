import { W, H } from './types';

/** Pointer position in stage coordinates (0..640, 0..400), whatever the on-screen scale. */
export function localPoint(e: { clientX: number; clientY: number }, el: Element): { x: number; y: number } {
  const r = el.getBoundingClientRect();
  return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height };
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Start a pointer drag on `el`; `move` gets stage coordinates. */
export function drag(
  e: PointerEvent,
  el: Element,
  move: (p: { x: number; y: number }) => void,
  end?: () => void,
) {
  e.preventDefault();
  e.stopPropagation();
  const target = e.currentTarget as Element;
  target.setPointerCapture?.(e.pointerId);
  const onMove = (ev: PointerEvent) => move(localPoint(ev, el));
  const onUp = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    end?.();
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
}

/** Parse #rgb / #rrggbb / #aarrggbb (Qt's order) into 0..1 channels. */
export function rgba(c: string): [number, number, number, number] {
  let h = c.replace('#', '');
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  if (h.length === 8) {
    const a = parseInt(h.slice(0, 2), 16) / 255;
    h = h.slice(2);
    return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255, a];
  }
  return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255, 1];
}

/** A Qt color string (#aarrggbb allowed) as a CSS color. */
export function css(c: string): string {
  const [r, g, b, a] = rgba(c);
  return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${+a.toFixed(3)})`;
}

/** Seeded random numbers, so a preset looks the same on every load. */
export function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}
