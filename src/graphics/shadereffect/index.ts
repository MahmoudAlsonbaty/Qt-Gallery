import type { Demo } from '../types';
import Stage from './Stage.svelte';
import { presets, code, showProp, SHADERS } from './demo.ts';
import { SOURCES } from './sources';

export const shadereffect: Demo = {
  Stage,
  presets,
  code,
  showProp,
  files: (_v, preset) => (SHADERS[preset] ?? []).map((name) => ({ name, code: SOURCES[name], lang: 'GLSL' })),
  hint: 'The preview runs the same GLSL in WebGL 2 · Run real QML uses the compiled .qsb files',
};
