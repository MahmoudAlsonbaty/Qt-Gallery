// A port of QSmoothedAnimation (qtdeclarative, qquicksmoothedanimation.cpp): every time the
// target changes it plans a velocity profile from the current value and speed. The profile
// accelerates, cruises and decelerates so it arrives with zero speed:
//
//   maximumEasingTime: -1   a triangle: speeds up for half the time, slows down for the other
//                           half, peaking at twice `velocity` (velocity is the *average* speed)
//   maximumEasingTime:  N   a trapezoid: at most N ms of speeding up and of slowing down
//   maximumEasingTime:  0   constant speed: no easing at all
//
// `duration` caps the time: if both are set, the shorter animation wins.

export type ReversingMode = 'Eased' | 'Immediate' | 'Sync';

export interface SmoothedParams {
  velocity: number; // units per second, 200 in Qt
  duration: number; // ms, -1 = unset
  maximumEasingTime: number; // ms, -1 = unset
  reversingMode: ReversingMode;
}

export const SMOOTHED_DEFAULTS: SmoothedParams = { velocity: 200, duration: -1, maximumEasingTime: -1, reversingMode: 'Eased' };

export interface SmoothedState {
  value: number;
  to: number;
  running: boolean;
  /** Speed towards the current target, in units/s (negative = moving away). */
  trackVelocity: number;
  // The planned profile, relative to `initial`, in the direction of the target.
  initial: number;
  invert: boolean;
  s: number; vi: number; a: number; d: number; vp: number;
  tp: number; td: number; tf: number; sp: number; sd: number;
  /** Seconds since the current profile started. */
  t: number;
}

export function smoothedState(value: number): SmoothedState {
  return { value, to: value, running: false, trackVelocity: 0, initial: value, invert: false, s: 0, vi: 0, a: 0, d: 0, vp: 0, tp: 0, td: 0, tf: 0, sp: 0, sd: 0, t: 0 };
}

function recalc(st: SmoothedState, p: SmoothedParams): boolean {
  const s = (st.invert ? -1 : 1) * (st.to - st.initial);
  const vi = st.vi;
  let tf: number;
  if (p.duration >= 0 && p.velocity > 0) tf = Math.min(s / p.velocity, p.duration / 1000);
  else if (p.duration >= 0) tf = p.duration / 1000;
  else if (p.velocity > 0) tf = s / p.velocity;
  else return false;
  if (!(tf > 0)) return false;
  st.s = s;
  st.tf = tf;

  const met = p.maximumEasingTime / 1000;
  if (p.maximumEasingTime === 0) {
    Object.assign(st, { a: 0, d: 0, tp: 0, td: tf, vp: s / tf, sp: 0, sd: 0 });
  } else if (p.maximumEasingTime > 0 && tf >= 2 * met) {
    // Trapezoid: met seconds from vi up to vp, cruise, met seconds from vp down to 0.
    const vp = (s - 0.5 * vi * met) / (tf - met);
    const a = (vp - vi) / met;
    const d = vp / met;
    const sp = vi * met + 0.5 * a * met * met;
    Object.assign(st, { a, d, vp, tp: met, td: tf - met, sp, sd: sp + vp * (tf - 2 * met) });
  } else {
    // Triangle: equal acceleration and deceleration, starting from vi, ending at 0.
    const c1 = 0.25 * tf * tf;
    const c2 = 0.5 * vi * tf - s;
    const c3 = -0.25 * vi * vi;
    const a = (-c2 + Math.sqrt(c2 * c2 - 4 * c1 * c3)) / (2 * c1);
    const tp = 0.5 * tf - (0.5 * vi) / a;
    const vp = a * tp + vi;
    const sp = 0.5 * a * tp * tp + vi * tp;
    Object.assign(st, { a, d: a, tp, td: tp, vp, sp, sd: sp });
  }
  return true;
}

/** The target changed (a Behavior restarted the animation). Plans a new profile. */
export function retarget(st: SmoothedState, to: number, p: SmoothedParams) {
  st.to = to;
  if (p.velocity === 0 && p.duration < 0) return;
  st.initial = st.value;
  if (to === st.initial) {
    st.running = false;
    st.trackVelocity = 0;
    return;
  }
  let vi = st.running ? st.trackVelocity : 0;
  const reversed = st.running && st.trackVelocity !== 0 && !st.invert === st.initial - to > 0;
  if (reversed) {
    if (p.reversingMode === 'Sync') {
      st.value = to;
      st.trackVelocity = 0;
      st.running = false;
      return;
    }
    vi = p.reversingMode === 'Immediate' ? 0 : -st.trackVelocity;
  }
  st.trackVelocity = vi;
  st.vi = vi;
  st.invert = to < st.initial;
  st.t = 0;
  if (!recalc(st, p)) {
    st.value = to;
    st.running = false;
    st.trackVelocity = 0;
    return;
  }
  st.running = true;
}

/** Advance by dt seconds. Returns true once it has arrived. */
export function stepSmoothed(st: SmoothedState, dt: number): boolean {
  if (!st.running) return true;
  st.t += dt;
  let t = st.t;
  let v: number;
  if (t < st.tp) {
    st.trackVelocity = st.vi + t * st.a;
    v = 0.5 * st.a * t * t + st.vi * t;
  } else if (t < st.td) {
    t -= st.tp;
    st.trackVelocity = st.vp;
    v = st.sp + t * st.vp;
  } else if (t < st.tf) {
    t -= st.td;
    st.trackVelocity = st.vp - t * st.d;
    v = st.sd - 0.5 * st.d * t * t + st.vp * t;
  } else {
    st.trackVelocity = 0;
    st.running = false;
    v = st.s;
  }
  st.value = st.initial + (st.invert ? -1 : 1) * v;
  return !st.running;
}

/** Signed speed in scene units/s (positive = increasing value). */
export const speedOf = (st: SmoothedState) => (st.running ? (st.invert ? -1 : 1) * st.trackVelocity : 0);
