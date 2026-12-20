import type { Demo } from '../types';
import Stage from './Stage.svelte';
import { presets, code, showProp } from './demo.ts';

export const shape: Demo = {
  Stage,
  presets,
  code,
  showProp,
  hint: 'Drag the round and square handles · hover one to see its coordinates',
};
