// A tiny animation clock that behaves like QAbstractAnimation: duration, loops,
// pause / resume, stop, complete and alwaysRunToEnd, with Qt's signals.
// `speed` is a teaching aid (slow motion); it isn't part of QML.

// Safe during server rendering, where onDestroy also runs.
const caf = (id: number) => {
  if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(id);
};

export interface PlayerOptions {
  duration: () => number;
  /** 1, 2, 3… or -1 for Animation.Infinite. */
  loops?: () => number;
  alwaysRunToEnd?: () => boolean;
  emit?: (signal: string, args?: string) => void;
  /** Called on every frame while running and after a seek. */
  onFrame?: (progress: number, loop: number) => void;
}

export class Player {
  /** Progress through the current loop, 0…1 (before easing). */
  progress = $state(0);
  loop = $state(0);
  running = $state(false);
  paused = $state(false);
  speed = $state(1);
  /** Milliseconds into the whole run. */
  elapsed = $state(0);

  #opts: PlayerOptions;
  #raf = 0;
  #last = 0;
  #stopAtLoopEnd = false;

  constructor(opts: PlayerOptions) {
    this.#opts = opts;
  }

  get duration() {
    return Math.max(0, this.#opts.duration());
  }
  get loops() {
    const n = this.#opts.loops?.() ?? 1;
    return n < 0 ? Infinity : Math.max(1, n);
  }

  #emit(s: string, a?: string) {
    this.#opts.emit?.(s, a);
  }

  /** running = true. Does nothing if it already runs (like Qt). */
  start() {
    if (this.running) return;
    this.elapsed = 0;
    this.loop = 0;
    this.progress = 0;
    this.paused = false;
    this.#stopAtLoopEnd = false;
    this.running = true;
    this.#emit('started');
    if (this.#frame()) this.#schedule();
  }

  restart() {
    if (this.running) this.#halt(false);
    this.start();
  }

  pause() {
    if (!this.running || this.paused) return;
    this.paused = true;
    caf(this.#raf);
    this.#emit('pausedChanged', 'paused: true');
  }

  resume() {
    if (!this.running || !this.paused) return;
    this.paused = false;
    this.#emit('pausedChanged', 'paused: false');
    this.#schedule();
  }

  toggle() {
    if (!this.running) this.start();
    else if (this.paused) this.resume();
    else this.pause();
  }

  /** stop(): leaves the target where it is, unless alwaysRunToEnd is set. */
  stop() {
    if (!this.running) return;
    if (this.#opts.alwaysRunToEnd?.() && this.loops !== Infinity) {
      // Qt finishes the current loop, then stops.
      this.#stopAtLoopEnd = true;
      if (this.paused) this.resume();
      return;
    }
    this.#halt(true);
  }

  /** complete(): jump to the end values and stop. */
  complete() {
    if (!this.running) return;
    this.progress = 1;
    this.loop = this.loops === Infinity ? this.loop : this.loops - 1;
    this.#opts.onFrame?.(1, this.loop);
    this.#halt(true);
  }

  /** Scrub to a point of the current loop. Pauses a running animation. */
  seek(p: number) {
    if (this.running && !this.paused) this.pause();
    this.progress = Math.min(1, Math.max(0, p));
    this.elapsed = (this.loop + this.progress) * this.duration;
    this.#opts.onFrame?.(this.progress, this.loop);
  }

  dispose() {
    caf(this.#raf);
  }

  #halt(signal: boolean) {
    caf(this.#raf);
    const was = this.running;
    this.running = false;
    this.paused = false;
    if (signal && was) this.#emit('stopped');
  }

  #schedule() {
    caf(this.#raf);
    this.#last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(64, now - this.#last) * this.speed;
      this.#last = now;
      this.elapsed += dt;
      if (this.#frame()) this.#raf = requestAnimationFrame(tick);
    };
    this.#raf = requestAnimationFrame(tick);
  }

  /** Advance the visible state. Returns false when the run is over. */
  #frame(): boolean {
    const d = this.duration;
    const total = d * this.loops;
    if (d === 0 || this.elapsed >= total) {
      this.progress = 1;
      this.loop = this.loops === Infinity ? 0 : this.loops - 1;
      this.#opts.onFrame?.(1, this.loop);
      this.#finish();
      return false;
    }
    const loop = Math.floor(this.elapsed / d);
    if (this.#stopAtLoopEnd && loop > this.loop) {
      this.progress = 1;
      this.#opts.onFrame?.(1, this.loop);
      this.#halt(true);
      return false;
    }
    this.loop = loop;
    this.progress = (this.elapsed - loop * d) / d;
    this.#opts.onFrame?.(this.progress, this.loop);
    return true;
  }

  #finish() {
    this.#halt(true);
    this.#emit('finished');
  }
}

/** Format ms for the transport readout. */
export const ms = (n: number) => `${Math.round(n)} ms`;
