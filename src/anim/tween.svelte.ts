// Small helpers for the recipes: one-shot tweens and a Behavior-like animated value.
import { easing as makeEasing, lerp } from './easing';

export interface TweenOptions {
  duration: number;
  easing?: string | ((t: number) => number);
  overshoot?: number;
  amplitude?: number;
  period?: number;
}

const toFn = (o: TweenOptions) =>
  typeof o.easing === 'function'
    ? o.easing
    : makeEasing(o.easing ?? 'Linear', { overshoot: o.overshoot, amplitude: o.amplitude, period: o.period });

/** Run t from 0 to 1 over `duration` ms; resolves when done (or when cancelled). */
export function run(opts: TweenOptions, onUpdate: (eased: number, t: number) => void, signal?: AbortSignal): Promise<void> {
  const fn = toFn(opts);
  return new Promise((resolve) => {
    if (opts.duration <= 0) {
      onUpdate(1, 1);
      return resolve();
    }
    const t0 = performance.now();
    let raf = 0;
    signal?.addEventListener('abort', () => {
      cancelAnimationFrame(raf);
      resolve();
    });
    const tick = (now: number) => {
      if (signal?.aborted) return;
      const t = Math.min(1, (now - t0) / opts.duration);
      onUpdate(fn(t), t);
      if (t < 1) raf = requestAnimationFrame(tick);
      else resolve();
    };
    raf = requestAnimationFrame(tick);
  });
}

export const wait = (msDelay: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    const id = setTimeout(resolve, msDelay);
    signal?.addEventListener('abort', () => {
      clearTimeout(id);
      resolve();
    });
  });

/**
 * A number that animates to every new value, like `Behavior on x { NumberAnimation {} }`:
 * an interrupted animation restarts from wherever the value is right now.
 */
export class Animated {
  value = $state(0);
  target = $state(0);
  running = $state(false);
  opts: TweenOptions;
  #ctrl?: AbortController;

  constructor(initial: number, opts: TweenOptions) {
    this.value = initial;
    this.target = initial;
    this.opts = opts;
  }

  set(to: number, opts: Partial<TweenOptions> = {}) {
    this.#ctrl?.abort();
    const o = { ...this.opts, ...opts };
    this.target = to;
    if (o.duration <= 0) {
      this.value = to;
      return Promise.resolve();
    }
    const ctrl = (this.#ctrl = new AbortController());
    const from = this.value;
    this.running = true;
    return run(o, (e) => (this.value = lerp(from, to, e)), ctrl.signal).then(() => {
      if (this.#ctrl === ctrl) this.running = false;
    });
  }

  /** Jump without animating (Behavior.enabled = false). */
  jump(to: number) {
    this.#ctrl?.abort();
    this.running = false;
    this.value = this.target = to;
  }
}
