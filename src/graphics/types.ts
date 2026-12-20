import type { Component } from 'svelte';
import type { Values } from '../lib/types';

/** A real-world starting point for a graphics page: one click sets every value. */
export interface Preset {
  id: string;
  name: string;
  /** The use case, one or two sentences. */
  blurb: string;
  /** Things to try on the stage. */
  tries: string[];
  /** Merged over the page's prop defaults. May hold arrays (points, stops, data). */
  values: Values;
}

export interface StageProps {
  values: Values;
  /** Live readouts shown in the inspector (particle count, paint calls, ...). */
  stats: Record<string, string | number>;
  /** Log an event to the inspector. */
  emit: (event: string, detail?: string) => void;
  /** Show construction aids: control points, bounding boxes, gradient handles. */
  guides: boolean;
  preset: string;
}

export interface CodeFile {
  name: string;
  code: string;
  /** Language for the tab label, e.g. "GLSL". */
  lang?: string;
}

export interface Demo {
  Stage: Component<StageProps, object, 'values' | 'stats'>;
  presets: Preset[];
  /** A complete, runnable main.qml for the current values. Its root is 640 × 400. */
  code(values: Values, preset: string): string;
  /** More files to show next to main.qml, e.g. shaders. */
  files?(values: Values, preset: string): CodeFile[];
  /** Hide props that don't apply to the current example. */
  showProp?(name: string, values: Values, preset: string): boolean;
  /** Text under the stage legend: how to interact. */
  hint?: string;
  /** An editor shown under the stage (e.g. gradient stops). */
  Panel?: Component<{ values: Values; emit: (event: string, detail?: string) => void }, object, 'values'>;
  /** Hide the Guides toggle when the stage has nothing to show with it. */
  noGuides?: boolean;
}

export const W = 640;
export const H = 400;
