import type { Demo } from '../types';
import Stage from './Stage.svelte';
import { presets, code, showProp } from './demo.ts';

export const multieffect: Demo = {
  Stage,
  presets,
  code,
  showProp,
  noGuides: true,
  hint: 'The preview approximates MultiEffect with SVG filters · Run real QML for Qt\'s exact output',
};
