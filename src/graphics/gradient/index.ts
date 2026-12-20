import type { Demo } from '../types';
import Stage from './Stage.svelte';
import StopEditor from './StopEditor.svelte';
import { presets, code, showProp } from './demo.ts';

export const gradient: Demo = {
  Stage,
  Panel: StopEditor,
  presets,
  code,
  showProp,
  hint: 'Edit stops in the bar below · drag the round handles on Shape gradients',
};
