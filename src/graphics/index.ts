import type { Demo } from './types';
import { shape } from './shape/index.ts';
import { canvas } from './canvas/index.ts';
import { gradient } from './gradient/index.ts';
import { multieffect } from './multieffect/index.ts';
import { shadereffect } from './shadereffect/index.ts';
import { particlesystem } from './particlesystem/index.ts';

// Graphics pages pick their demo with `replica: "graphics:<key>"` in the frontmatter.
export const demos: Record<string, Demo> = { shape, canvas, gradient, multieffect, shadereffect, particlesystem };
