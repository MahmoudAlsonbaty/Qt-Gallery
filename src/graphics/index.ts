import type { Demo } from './types';
import { shape } from './shape/index.ts';
import { canvas } from './canvas/index.ts';
import { gradient } from './gradient/index.ts';

// Graphics pages pick their demo with `replica: "graphics:<key>"` in the frontmatter.
export const demos: Record<string, Demo> = { shape, canvas, gradient };
