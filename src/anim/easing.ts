// A port of QEasingCurve's built-in curves (qeasingcurve.cpp / Penner's equations),
// so the web replicas move exactly the way `easing.type` moves things in Qt.

export interface EasingParams {
  amplitude?: number; // Elastic, Bounce. Qt default 1.0
  period?: number; // Elastic. Qt default 0.3
  overshoot?: number; // Back. Qt default 1.70158
}

const PI = Math.PI;
const outIn = (outF: (t: number) => number, inF: (t: number) => number) => (t: number) =>
  t < 0.5 ? outF(2 * t) / 2 : inF(2 * t - 1) / 2 + 0.5;

// Quad … Quint
const inQuad = (t: number) => t * t;
const outQuad = (t: number) => -t * (t - 2);
const inOutQuad = (t: number) => {
  t *= 2;
  if (t < 1) return (t * t) / 2;
  t -= 1;
  return -0.5 * (t * (t - 2) - 1);
};
const inCubic = (t: number) => t * t * t;
const outCubic = (t: number) => {
  t -= 1;
  return t * t * t + 1;
};
const inOutCubic = (t: number) => {
  t *= 2;
  if (t < 1) return 0.5 * t * t * t;
  t -= 2;
  return 0.5 * (t * t * t + 2);
};
const inQuart = (t: number) => t * t * t * t;
const outQuart = (t: number) => {
  t -= 1;
  return -(t * t * t * t - 1);
};
const inOutQuart = (t: number) => {
  t *= 2;
  if (t < 1) return 0.5 * t * t * t * t;
  t -= 2;
  return -0.5 * (t * t * t * t - 2);
};
const inQuint = (t: number) => t * t * t * t * t;
const outQuint = (t: number) => {
  t -= 1;
  return t * t * t * t * t + 1;
};
const inOutQuint = (t: number) => {
  t *= 2;
  if (t < 1) return 0.5 * t * t * t * t * t;
  t -= 2;
  return 0.5 * (t * t * t * t * t + 2);
};

// Sine, Expo, Circ
const inSine = (t: number) => (t === 1 ? 1 : -Math.cos(t * (PI / 2)) + 1);
const outSine = (t: number) => Math.sin(t * (PI / 2));
const inOutSine = (t: number) => -0.5 * (Math.cos(PI * t) - 1);
const inExpo = (t: number) => (t === 0 || t === 1 ? t : Math.pow(2, 10 * (t - 1)) - 0.001);
const outExpo = (t: number) => (t === 1 ? 1 : 1.001 * (-Math.pow(2, -10 * t) + 1));
const inOutExpo = (t: number) => {
  if (t === 0) return 0;
  if (t === 1) return 1;
  t *= 2;
  if (t < 1) return 0.5 * Math.pow(2, 10 * (t - 1)) - 0.0005;
  return 0.5 * 1.0005 * (-Math.pow(2, -10 * (t - 1)) + 2);
};
const inCirc = (t: number) => -(Math.sqrt(1 - t * t) - 1);
const outCirc = (t: number) => {
  t -= 1;
  return Math.sqrt(1 - t * t);
};
const inOutCirc = (t: number) => {
  t *= 2;
  if (t < 1) return -0.5 * (Math.sqrt(1 - t * t) - 1);
  t -= 2;
  return 0.5 * (Math.sqrt(1 - t * t) + 1);
};

// Elastic
function inElasticH(t: number, b: number, c: number, d: number, a: number, p: number) {
  if (t === 0) return b;
  let ta = t / d;
  if (ta === 1) return b + c;
  let s: number;
  if (a < Math.abs(c)) {
    a = c;
    s = p / 4;
  } else s = (p / (2 * PI)) * Math.asin(c / a);
  ta -= 1;
  return -(a * Math.pow(2, 10 * ta) * Math.sin(((ta * d - s) * (2 * PI)) / p)) + b;
}
function outElasticH(t: number, _b: number, c: number, _d: number, a: number, p: number) {
  if (t === 0) return 0;
  if (t === 1) return c;
  let s: number;
  if (a < c) {
    a = c;
    s = p / 4;
  } else s = (p / (2 * PI)) * Math.asin(c / a);
  return a * Math.pow(2, -10 * t) * Math.sin(((t - s) * (2 * PI)) / p) + c;
}
function inOutElastic(t: number, a: number, p: number) {
  if (t === 0) return 0;
  t *= 2;
  if (t === 2) return 1;
  let s: number;
  if (a < 1) {
    a = 1;
    s = p / 4;
  } else s = (p / (2 * PI)) * Math.asin(1 / a);
  if (t < 1) return -0.5 * (a * Math.pow(2, 10 * (t - 1)) * Math.sin(((t - 1 - s) * (2 * PI)) / p));
  return a * Math.pow(2, -10 * (t - 1)) * Math.sin(((t - 1 - s) * (2 * PI)) / p) * 0.5 + 1;
}

// Back
const inBack = (t: number, s: number) => t * t * ((s + 1) * t - s);
const outBack = (t: number, s: number) => {
  t -= 1;
  return t * t * ((s + 1) * t + s) + 1;
};
const inOutBack = (t: number, s: number) => {
  t *= 2;
  s *= 1.525;
  if (t < 1) return 0.5 * (t * t * ((s + 1) * t - s));
  t -= 2;
  return 0.5 * (t * t * ((s + 1) * t + s) + 2);
};

// Bounce
function outBounceH(t: number, c: number, a: number) {
  if (t === 1) return c;
  if (t < 4 / 11) return c * (7.5625 * t * t);
  if (t < 8 / 11) {
    t -= 6 / 11;
    return -a * (1 - (7.5625 * t * t + 0.75)) + c;
  }
  if (t < 10 / 11) {
    t -= 9 / 11;
    return -a * (1 - (7.5625 * t * t + 0.9375)) + c;
  }
  t -= 21 / 22;
  return -a * (1 - (7.5625 * t * t + 0.984375)) + c;
}
const outBounce = (t: number, a: number) => outBounceH(t, 1, a);
const inBounce = (t: number, a: number) => 1 - outBounceH(1 - t, 1, a);
const inOutBounce = (t: number, a: number) => (t < 0.5 ? inBounce(2 * t, a) / 2 : t === 1 ? 1 : outBounce(2 * t - 1, a) / 2 + 0.5);
const outInBounce = (t: number, a: number) => (t < 0.5 ? outBounceH(t * 2, 0.5, a) : 1 - outBounceH(2 - 2 * t, 0.5, a));

/** Every built-in `Easing.*` type, in the order Qt's docs list them. */
export const EASING_TYPES = [
  'Linear',
  'InQuad', 'OutQuad', 'InOutQuad', 'OutInQuad',
  'InCubic', 'OutCubic', 'InOutCubic', 'OutInCubic',
  'InQuart', 'OutQuart', 'InOutQuart', 'OutInQuart',
  'InQuint', 'OutQuint', 'InOutQuint', 'OutInQuint',
  'InSine', 'OutSine', 'InOutSine', 'OutInSine',
  'InExpo', 'OutExpo', 'InOutExpo', 'OutInExpo',
  'InCirc', 'OutCirc', 'InOutCirc', 'OutInCirc',
  'InElastic', 'OutElastic', 'InOutElastic', 'OutInElastic',
  'InBack', 'OutBack', 'InOutBack', 'OutInBack',
  'InBounce', 'OutBounce', 'InOutBounce', 'OutInBounce',
] as const;
export type EasingType = (typeof EASING_TYPES)[number];

/** Which of easing.amplitude / period / overshoot a curve listens to. */
export function easingUses(type: string): { amplitude: boolean; period: boolean; overshoot: boolean } {
  return {
    amplitude: /Elastic|Bounce/.test(type),
    period: /Elastic/.test(type),
    overshoot: /Back/.test(type),
  };
}

/** Build the curve function for an easing type: progress 0…1 in, eased progress out. */
export function easing(type: string, params: EasingParams = {}): (t: number) => number {
  const a = params.amplitude ?? 1;
  const p = params.period ?? 0.3;
  const s = params.overshoot ?? 1.70158;
  const inEl = (t: number) => inElasticH(t, 0, 1, 1, a, p);
  const outEl = (t: number) => outElasticH(t, 0, 1, 1, a, p);
  const f: Record<string, (t: number) => number> = {
    Linear: (t) => t,
    InQuad: inQuad, OutQuad: outQuad, InOutQuad: inOutQuad, OutInQuad: outIn(outQuad, inQuad),
    InCubic: inCubic, OutCubic: outCubic, InOutCubic: inOutCubic, OutInCubic: outIn(outCubic, inCubic),
    InQuart: inQuart, OutQuart: outQuart, InOutQuart: inOutQuart, OutInQuart: outIn(outQuart, inQuart),
    InQuint: inQuint, OutQuint: outQuint, InOutQuint: inOutQuint, OutInQuint: outIn(outQuint, inQuint),
    InSine: inSine, OutSine: outSine, InOutSine: inOutSine, OutInSine: outIn(outSine, inSine),
    InExpo: inExpo, OutExpo: outExpo, InOutExpo: inOutExpo, OutInExpo: outIn(outExpo, inExpo),
    InCirc: inCirc, OutCirc: outCirc, InOutCirc: inOutCirc, OutInCirc: outIn(outCirc, inCirc),
    InElastic: inEl,
    OutElastic: outEl,
    InOutElastic: (t) => inOutElastic(t, a, p),
    OutInElastic: (t) => (t < 0.5 ? outElasticH(t * 2, 0, 0.5, 1, a, p) : inElasticH(2 * t - 1, 0.5, 0.5, 1, a, p)),
    InBack: (t) => inBack(t, s), OutBack: (t) => outBack(t, s), InOutBack: (t) => inOutBack(t, s),
    OutInBack: outIn((t) => outBack(t, s), (t) => inBack(t, s)),
    InBounce: (t) => inBounce(t, a), OutBounce: (t) => outBounce(t, a), InOutBounce: (t) => inOutBounce(t, a),
    OutInBounce: (t) => outInBounce(t, a),
  };
  const fn = f[type] ?? f.Linear;
  return (t: number) => (t <= 0 ? (type === 'Linear' ? 0 : fn(0)) : t >= 1 ? 1 : fn(t));
}

/** Easing from a values record that uses Qt's dotted names (`easing.type`, `easing.amplitude`…). */
export function easingFrom(values: Record<string, unknown>, prefix = 'easing'): (t: number) => number {
  return easing(String(values[`${prefix}.type`] ?? 'Linear'), {
    amplitude: values[`${prefix}.amplitude`] as number | undefined,
    period: values[`${prefix}.period`] as number | undefined,
    overshoot: values[`${prefix}.overshoot`] as number | undefined,
  });
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Interpolate two #rrggbb / #aarrggbb colors per channel, the way QVariantAnimation does. */
export function lerpColor(from: string, to: string, t: number): string {
  const a = parseColor(from);
  const b = parseColor(to);
  // Qt clamps each channel, so an overshooting curve saturates instead of wrapping.
  const c = a.map((v, i) => Math.max(0, Math.min(255, Math.round(lerp(v, b[i], t)))));
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${(c[3] / 255).toFixed(3)})`;
}

export function parseColor(s: string): [number, number, number, number] {
  let h = s.trim().replace('#', '');
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  if (h.length === 6) h = 'ff' + h; // Qt writes alpha first: #aarrggbb
  const n = parseInt(h, 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, (n >>> 24) & 255];
}
