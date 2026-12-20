// A port of QQuickSpringAnimation's stepping (qquickspringanimation.cpp).
// Qt advances the spring in fixed 16 ms steps, so we do too: the motion matches Qt
// frame for frame, whatever the browser's refresh rate.

export interface SpringParams {
  spring: number; // 0 = no spring: move at `velocity` instead
  damping: number; // 0…1 (Qt clamps above 1)
  mass: number; // 1 = ignore mass
  epsilon: number; // when |velocity| and |distance| both fall below it, snap and stop
  velocity: number; // max velocity, units per second. 0 = no limit
  modulus: number; // 0 = none, 360 = wrap angles
}

export const SPRING_DEFAULTS: SpringParams = { spring: 0, damping: 0, mass: 1, epsilon: 0.01, velocity: 0, modulus: 0 };

export interface SpringState {
  value: number;
  velocity: number;
  to: number;
}

/** Advance by `elapsed` ms. Returns true when the spring has come to rest. */
export function stepSpring(s: SpringState, p: SpringParams, elapsed: number): boolean {
  const damping = Math.min(1, Math.max(0, p.damping));
  const useMass = p.mass !== 1;
  const wrap = (v: number) => (p.modulus > 0 ? ((v % p.modulus) + p.modulus) % p.modulus : v);

  if (p.spring > 0) {
    const count = Math.floor(elapsed / 16);
    for (let i = 0; i < count; i++) {
      let diff = s.to - s.value;
      if (p.modulus > 0 && Math.abs(diff) > p.modulus / 2) diff += diff < 0 ? p.modulus : -p.modulus;
      if (useMass) s.velocity = s.velocity + (p.spring * diff - damping * s.velocity) / p.mass;
      else s.velocity = s.velocity + p.spring * diff - damping * s.velocity;
      if (p.velocity > 0) s.velocity = Math.max(-p.velocity, Math.min(p.velocity, s.velocity));
      s.value = wrap(s.value + (s.velocity * 16) / 1000);
    }
    if (Math.abs(s.velocity) < p.epsilon && Math.abs(s.to - s.value) < p.epsilon) {
      s.velocity = 0;
      s.value = s.to;
      return true;
    }
    return false;
  }

  // No spring: move towards `to` at a constant velocity, or jump if there is none.
  if (p.velocity <= 0) {
    s.value = s.to;
    s.velocity = 0;
    return true;
  }
  let diff = s.to - s.value;
  if (p.modulus > 0 && Math.abs(diff) > p.modulus / 2) diff += diff < 0 ? p.modulus : -p.modulus;
  const moveBy = (elapsed * p.velocity) / 1000;
  if (Math.abs(diff) <= moveBy) {
    s.value = s.to;
    s.velocity = 0;
    return true;
  }
  s.velocity = Math.sign(diff) * p.velocity;
  s.value = wrap(s.value + Math.sign(diff) * moveBy);
  return false;
}

/** Simulate a spring from rest, for plotting its response curve. */
export function springCurve(p: SpringParams, from: number, to: number, maxMs = 4000): { t: number; v: number }[] {
  const s: SpringState = { value: from, velocity: 0, to };
  const pts = [{ t: 0, v: from }];
  for (let t = 16; t <= maxMs; t += 16) {
    const done = stepSpring(s, p, 16);
    pts.push({ t, v: s.value });
    if (done) break;
  }
  return pts;
}
