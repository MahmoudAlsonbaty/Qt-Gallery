// The card shared by the States and Transition pages: its base values and each state's PropertyChanges.

export interface CardProps {
  'card.height': number;
  'card.color': string;
  'details.opacity': number;
  'avatar.scale': number;
  'card.opacity': number;
  'badge.opacity': number;
}

export const BASE: CardProps = {
  'card.height': 64,
  'card.color': '#2a2f3a',
  'details.opacity': 0,
  'avatar.scale': 1,
  'card.opacity': 1,
  'badge.opacity': 0,
};

/** PropertyChanges of each named state: only what differs from the base. */
export const STATES: Record<string, Partial<CardProps>> = {
  base: {},
  expanded: { 'card.height': 150, 'details.opacity': 1, 'avatar.scale': 1.25 },
  selected: { 'card.color': '#1f5130', 'badge.opacity': 1 },
  disabled: { 'card.opacity': 0.4 },
};

export const resolve = (state: string): CardProps => ({ ...BASE, ...(STATES[state] ?? {}) });

/** How a State would be written in QML. */
export function stateQml(name: string): string {
  const ch = STATES[name];
  const parts = Object.entries(ch).map(([k, v]) => `${k}: ${typeof v === 'string' ? `"${v}"` : v}`);
  return `State { name: "${name}"; PropertyChanges { ${parts.join('; ')} } }`;
}

import { lerp, lerpColor } from './easing';

/** Interpolate every card property, the way a Transition's animations would. */
export function mix(a: CardProps, b: CardProps, e: number, keys?: (keyof CardProps)[]): CardProps {
  const out = { ...a };
  for (const k of keys ?? (Object.keys(a) as (keyof CardProps)[])) {
    if (k === 'card.color') out[k] = lerpColor(a[k], b[k], e);
    else (out[k] as number) = lerp(a[k] as number, b[k] as number, e);
  }
  return out;
}
