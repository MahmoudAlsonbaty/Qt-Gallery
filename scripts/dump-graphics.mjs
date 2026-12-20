// Writes every graphics example's main.qml (at its preset values) to a folder, so they
// can be checked with real Qt:
//
//   node scripts/dump-graphics.mjs <outDir> [demo]
//   C:/Qt/6.12.1/mingw_64/bin/qml.exe <outDir>/shape-curve.qml
//
// Needs Node 23.6+ (it imports the .ts files directly).
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const out = process.argv[2] ?? 'graphics-qml';
const only = process.argv[3];
mkdirSync(out, { recursive: true });

// Prop defaults come from the page frontmatter.
function defaults(slug) {
  const src = readFileSync(new URL(`../src/content/components/${slug}.mdx`, import.meta.url), 'utf8');
  const fm = src.split('---')[1];
  const vals = {};
  for (const m of fm.matchAll(/\{ name: ([\w.]+), type: (\w+), default: ("[^"]*"|[^,]+),/g)) {
    let v = m[3].trim();
    if (v.startsWith('"')) v = JSON.parse(v);
    else if (v === 'true' || v === 'false') v = v === 'true';
    else if (!isNaN(Number(v))) v = Number(v);
    vals[m[1]] = v;
  }
  return vals;
}

const demos = ['shape', 'canvas', 'gradient', 'multieffect', 'shadereffect', 'particlesystem'];
for (const name of demos) {
  if (only && only !== name) continue;
  let mod;
  try {
    mod = await import(`../src/graphics/${name}/demo.ts`);
  } catch (e) {
    if (e.code === 'ERR_MODULE_NOT_FOUND' && String(e.message).includes(`${name}/demo.ts`)) continue;
    throw e;
  }
  const base = defaults(name);
  for (const p of mod.presets) {
    const v = { ...base, ...structuredClone(p.values) };
    const file = join(out, `${name}-${p.id}.qml`);
    writeFileSync(file, mod.code(v, p.id));
    for (const f of mod.files?.(v, p.id) ?? []) if (f.write !== false) writeFileSync(join(out, f.name), f.code);
    console.log(file);
  }
}
