export type PropType = 'real' | 'int' | 'bool' | 'enum' | 'string' | 'color';

export interface PropDef {
  name: string;
  type: PropType;
  /** Initial value in the playground. */
  default: unknown;
  /** Qt's own default. When the current value equals it, the line is left out of the snippet. */
  qt?: unknown;
  min?: number;
  max?: number;
  step?: number;
  options?: string[];
  /** Prefix for enum values in QML, e.g. "Slider." gives Slider.SnapAlways. */
  prefix?: string;
  /** The replica also writes this value (dragging a slider moves `value`). */
  live?: boolean;
  /** Not a QML property line: only used by {{placeholders}} in the body. */
  virtual?: boolean;
  /** Always emit, even when equal to the Qt default. */
  always?: boolean;
  since?: string;
  doc?: string;
  group?: string;
}

export interface SignalDef {
  name: string;
  args?: string;
  doc?: string;
}

export interface PartDef {
  name: string;
  doc: string;
}

export interface ComponentDef {
  name: string;
  slug: string;
  module: string;
  category: string;
  since: string;
  inherits?: string;
  summary: string;
  replica: string;
  props: PropDef[];
  signals: SignalDef[];
  parts: PartDef[];
  /** Lines placed inside the component before the property lines (an `id`, a `target`). Same syntax as body. */
  head?: string;
  /** Replaces `Name` on the snippet's first line, e.g. `Behavior on {{property}}`. */
  opener?: string;
  /** Extra lines placed inside the component after the property lines. Supports {{prop}} and `?prop=Value: ` line guards. */
  body?: string;
  /** Full runnable example. {{snippet}} is replaced by the generated snippet. */
  example?: string;
  imports?: string[];
  related: string[];
  docs?: string;
  /** Layout pages: the starting tree of the layout lab, used instead of a replica. */
  lab?: { kind: string; props?: Values; children?: unknown[] };
}

export type Values = Record<string, unknown>;
