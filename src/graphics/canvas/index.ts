import type { Demo } from '../types';
import Stage from './Stage.svelte';
import { presets, code, showProp } from './demo.ts';

export const canvas: Demo = {
  Stage,
  presets,
  code,
  showProp,
  noGuides: true,
  hint: 'The preview runs the onPaint code from main.qml in your browser',
};
