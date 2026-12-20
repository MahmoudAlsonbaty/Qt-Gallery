import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const prop = z.object({
  name: z.string(),
  type: z.enum(['real', 'int', 'bool', 'enum', 'string', 'color']),
  default: z.unknown(),
  qt: z.unknown().optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  step: z.number().optional(),
  options: z.array(z.string()).optional(),
  prefix: z.string().optional(),
  live: z.boolean().optional(),
  virtual: z.boolean().optional(),
  always: z.boolean().optional(),
  since: z.string().optional(),
  doc: z.string().optional(),
  group: z.string().optional(),
});

// A layout lab tree: the root container and its starting children.
const labNode: z.ZodType<{ kind: string; props?: Record<string, unknown>; children?: unknown[] }> = z.lazy(() =>
  z.object({ kind: z.string(), props: z.record(z.string(), z.unknown()).optional(), children: z.array(labNode).optional() }),
);

const components = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/components' }),
  schema: z.object({
    name: z.string(),
    module: z.string(),
    category: z.string(),
    since: z.string(),
    inherits: z.string().optional(),
    summary: z.string(),
    replica: z.string(),
    props: z.array(prop),
    signals: z.array(z.object({ name: z.string(), args: z.string().optional(), doc: z.string().optional() })),
    parts: z.array(z.object({ name: z.string(), doc: z.string() })).default([]),
    opener: z.string().optional(),
    head: z.string().optional(),
    body: z.string().optional(),
    example: z.string().optional(),
    imports: z.array(z.string()).optional(),
    related: z.array(z.string()).default([]),
    docs: z.string().optional(),
    lab: labNode.optional(),
  }),
});

export const collections = { components };
