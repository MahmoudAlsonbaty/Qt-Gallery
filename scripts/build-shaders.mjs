// Compiles the ShaderEffect page's shaders (src/graphics/shadereffect/shaders/) to .qsb
// files in qml-runner/shaders/, which the WebAssembly runner bundles at
// qrc:/snippet/shaders/, so "shaders/ripple.frag.qsb" in a snippet resolves to them.
//
//   QSB_BIN=C:/Qt/6.12.1/mingw_64/bin/qsb.exe node scripts/build-shaders.mjs
//
// Run it after changing a shader, and commit the .qsb files (CI doesn't run qsb).
import { spawnSync } from 'node:child_process';
import { readdirSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const qsb = process.env.QSB_BIN ?? 'qsb';
const src = new URL('../src/graphics/shadereffect/shaders/', import.meta.url);
const out = new URL('../qml-runner/shaders/', import.meta.url);
mkdirSync(out, { recursive: true });
let failed = false;
for (const f of readdirSync(src)) {
  if (!/\.(frag|vert)$/.test(f)) continue;
  // GLSL ES 100 and 300 cover WebGL 1 and 2 (Qt for WebAssembly); the rest cover desktop.
  const r = spawnSync(qsb, ['--glsl', '100 es,120,150,300 es', '--hlsl', '50', '--msl', '12', '-o', fileURLToPath(new URL(f + '.qsb', out)), fileURLToPath(new URL(f, src))], { encoding: 'utf8' });
  if (r.status !== 0) { failed = true; console.error(`${f}:\n${r.stderr || r.error}`); } else console.log(`${f}.qsb`);
}
process.exit(failed ? 1 : 0);
