import type { Demo } from '../types';
import Stage from './Stage.svelte';
import { presets, code, showProp } from './demo.ts';

export const particlesystem: Demo = {
  Stage,
  presets,
  code,
  showProp,
  noGuides: true,
  hint: 'The preview simulates QtQuick.Particles in your browser · Run real QML for the real thing',
};
