// Checks the layout lab's engine (src/layoutlab/engine.ts) against real Qt.
//
// Builds random trees of layouts, positioners and anchors, writes them as QML, runs them
// with the `qml` tool (offscreen) and compares every item's geometry with the engine's.
//
//   QML_BIN=C:/Qt/6.12.1/mingw_64/bin/qml.exe node scripts/check-layout-engine.mjs [count] [seed]
//
// Needs Node 23.6+ (it imports the .ts files directly). Only Rectangles and Items are used,
// since control sizes depend on the style and fonts.

import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defaults, uniqueId, isLayout } from '../src/layoutlab/kinds.ts';
import { layoutTree } from '../src/layoutlab/engine.ts';
import { taggedSnippet } from '../src/layoutlab/codegen.ts';

const QML = process.env.QML_BIN ?? 'qml';
const count = Number(process.argv[2] ?? 150);
let seed = Number(process.argv[3] ?? 1);
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const int = (a, b) => a + Math.floor(rand() * (b - a + 1));
const chance = (p) => rand() < p;
const pick = (a) => a[Math.floor(rand() * a.length)];

let uid = 1;
function make(kind, parent, taken) {
  const props = defaults(kind, parent);
  const n = { uid: uid++, kind, id: uniqueId(kind, taken), props, children: [] };
  taken.add(n.id);
  const P = props;
  if (parent && isLayout(parent)) {
    if (kind === 'Rectangle' || kind === 'Item') {
      P.implicitWidth = chance(0.15) ? 0 : int(5, 120);
      P.implicitHeight = chance(0.15) ? 0 : int(5, 80);
    }
    if (parent !== 'StackLayout' || chance(0.3)) {
      P['Layout.fillWidth'] = chance(0.45);
      P['Layout.fillHeight'] = chance(0.35);
    }
    for (const A of ['Width', 'Height']) {
      if (chance(0.2)) P[`Layout.preferred${A}`] = int(0, 150);
      if (chance(0.2)) P[`Layout.minimum${A}`] = int(0, 80);
      if (chance(0.2)) P[`Layout.maximum${A}`] = int(10, 200);
    }
    if (parent !== 'StackLayout') {
      if (chance(0.25)) P['Layout.alignment.h'] = pick(['AlignLeft', 'AlignHCenter', 'AlignRight']);
      if (chance(0.25)) P['Layout.alignment.v'] = pick(['AlignTop', 'AlignVCenter', 'AlignBottom']);
      if (chance(0.15)) P['Layout.margins'] = int(1, 12);
      if (chance(0.1)) P['Layout.leftMargin'] = int(0, 12);
      if (chance(0.15)) P['Layout.horizontalStretchFactor'] = int(0, 4);
      if (chance(0.1)) P['Layout.verticalStretchFactor'] = int(0, 4);
    }
    if (parent === 'GridLayout') {
      if (chance(0.15)) P['Layout.columnSpan'] = int(2, 3);
      if (chance(0.1)) P['Layout.rowSpan'] = 2;
      if (chance(0.08)) P['Layout.row'] = int(0, 3);
      if (chance(0.08)) P['Layout.column'] = int(0, 3);
    }
  } else if (parent) {
    if (kind === 'Rectangle' || kind === 'Item') {
      P.width = chance(0.08) ? 0 : int(5, 120);
      P.height = chance(0.08) ? 0 : int(5, 80);
    }
  }
  if (parent && parent !== 'StackLayout' && chance(0.06)) P.visible = false;
  return n;
}

function container(kind, parent, taken, depth) {
  const n = make(kind, parent, taken);
  const P = n.props;
  if (!parent && kind !== 'Anchors') {
    P.width = chance(0.75) ? int(40, 500) : -1;
    P.height = chance(0.6) ? int(30, 300) : -1;
  }
  if ('spacing' in P) P.spacing = int(0, 15);
  if (kind === 'GridLayout') {
    P.columns = pick([-1, 2, 3, 4]);
    P.columnSpacing = int(0, 12);
    P.rowSpacing = int(0, 12);
    if (chance(0.2)) { P.flow = 'TopToBottom'; P.rows = pick([2, 3]); }
    if (chance(0.15)) P.uniformCellWidths = true;
    if (chance(0.15)) P.uniformCellHeights = true;
  }
  if ((kind === 'RowLayout' || kind === 'ColumnLayout') && chance(0.12)) P.uniformCellSizes = true;
  if ('layoutDirection' in P && chance(0.2)) P.layoutDirection = 'RightToLeft';
  if (kind === 'StackLayout') P.currentIndex = int(0, 2);
  if (kind === 'Grid') {
    P.columns = pick([-1, 2, 3]);
    if (chance(0.3)) P.rows = pick([2, 3]);
    if (chance(0.3)) P.flow = 'TopToBottom';
    P.horizontalItemAlignment = pick(['AlignLeft', 'AlignHCenter', 'AlignRight']);
    P.verticalItemAlignment = pick(['AlignTop', 'AlignVCenter', 'AlignBottom']);
    if (chance(0.3)) P.rowSpacing = int(0, 10);
  }
  if (kind === 'Flow' && chance(0.3)) P.flow = 'TopToBottom';
  if ('padding' in P && chance(0.3)) P.padding = int(0, 10);
  if ('topPadding' in P && chance(0.15)) P.topPadding = int(0, 10);
  if (kind === 'Anchors') { P.width = int(150, 400); P.height = int(100, 300); }

  const k = int(1, Number(process.env.KIDS ?? 5));
  for (let i = 0; i < k; i++) {
    const nested = depth < 2 && chance(Number(process.env.NEST ?? 0.18));
    const ck = nested ? pick(['RowLayout', 'ColumnLayout', 'GridLayout', 'Row', 'Column', 'Flow']) : pick(['Rectangle', 'Rectangle', 'Item']);
    const c = nested ? container(ck, kind, taken, depth + 1) : make(ck, kind, taken);
    if (kind === 'Anchors') anchorize(c, n.children);
    n.children.push(c);
  }
  return n;
}

function anchorize(c, before) {
  const P = c.props;
  const targets = ['parent', ...before.map((b) => b.id)];
  if (chance(0.15)) { P['anchors.fill'] = pick(targets); P['anchors.margins'] = int(0, 15); return; }
  if (chance(0.15)) { P['anchors.centerIn'] = pick(targets); P['anchors.horizontalCenterOffset'] = int(-20, 20); return; }
  const H = ['left', 'horizontalCenter', 'right'], V = ['top', 'verticalCenter', 'bottom'];
  const used = new Set();
  for (let i = 0; i < int(0, 2); i++) {
    const own = pick(['anchors.left', 'anchors.right', 'anchors.horizontalCenter']);
    if (used.has(own)) continue;
    used.add(own);
    P[own] = `${pick(targets)}.${pick(H)}`;
  }
  for (let i = 0; i < int(0, 2); i++) {
    const own = pick(['anchors.top', 'anchors.bottom', 'anchors.verticalCenter']);
    if (used.has(own)) continue;
    used.add(own);
    P[own] = `${pick(targets)}.${pick(V)}`;
  }
  if (chance(0.4)) P['anchors.margins'] = int(0, 20);
  if (chance(0.3)) P['anchors.leftMargin'] = int(0, 20);
  if (chance(0.3)) P['anchors.verticalCenterOffset'] = int(-15, 15);
  P.x = int(0, 50);
  P.y = int(0, 50);
}

const roots = ['RowLayout', 'ColumnLayout', 'GridLayout', 'StackLayout', 'Row', 'Column', 'Grid', 'Flow', 'Anchors'];
const cases = Array.from({ length: count }, (_, i) => container(roots[i % roots.length], undefined, new Set(), 0));
const snippets = cases.map(taggedSnippet);
if (process.env.DUMP) writeFileSync(process.env.DUMP_FILE ?? 'lab-case.json', JSON.stringify(cases[Number(process.env.DUMP)], null, 1));

const harness = `import QtQuick
import QtQuick.Layouts
Item {
    id: top
    width: 3000; height: 3000
    property var sources: ${JSON.stringify(snippets)}
    function dump(o, i) {
        for (let k = 0; k < o.children.length; k++) {
            const c = o.children[k];
            if (c.objectName) console.log("G|" + i + "|" + c.objectName + "|" + c.x + "|" + c.y + "|" + c.width + "|" + c.height + "|" + c.visible);
            dump(c, i);
        }
    }
    property var made: []
    Component.onCompleted: {
        for (let i = 0; i < sources.length; i++)
            made.push(Qt.createQmlObject("import QtQuick; import QtQuick.Layouts\\n" + sources[i], top));
        timer.start();
    }
    Timer {
        id: timer; interval: 300
        onTriggered: {
            for (let i = 0; i < made.length; i++) {
                const r = made[i];
                console.log("G|" + i + "|" + r.objectName + "|0|0|" + r.width + "|" + r.height + "|true");
                dump(r, i);
            }
            Qt.quit();
        }
    }
}
`;
const dir = mkdtempSync(join(tmpdir(), 'lab-check-'));
const file = join(dir, 'check.qml');
writeFileSync(file, harness);
// console.log goes to stderr with QT_FORCE_STDERR_LOGGING.
const run = spawnSync(QML, [file], {
  env: { ...process.env, QT_QPA_PLATFORM: 'offscreen', QT_FORCE_STDERR_LOGGING: '1' },
  encoding: 'utf8',
  maxBuffer: 64 << 20,
});
const text = run.stdout + run.stderr;

const real = new Map();
for (const line of text.split(/\r?\n/)) {
  const m = line.match(/G\|(\d+)\|(\d+)\|([-\d.e]+)\|([-\d.e]+)\|([-\d.e]+)\|([-\d.e]+)\|(true|false)/);
  if (m) real.set(`${m[1]}:${m[2]}`, { x: +m[3], y: +m[4], w: +m[5], h: +m[6], visible: m[7] === 'true' });
}
const warnings = text.split(/\r?\n/).filter((l) => /Error|error:/.test(l)).slice(0, 5);
if (warnings.length) console.log('QML errors:\n' + warnings.join('\n'));

let bad = 0, checked = 0;
const failures = [];
cases.forEach((root, i) => {
  const geo = layoutTree(root, (s) => s.length * 7);
  const diffs = [];
  const walk = (n, hiddenAbove) => {
    const g = geo.get(n.uid);
    const r = real.get(`${i}:${n.uid}`);
    const hidden = hiddenAbove || g?.hidden;
    if (g && r && !hidden && r.visible) {
      checked++;
      const off = Math.max(Math.abs(g.x - r.x), Math.abs(g.y - r.y), Math.abs(g.w - r.w), Math.abs(g.h - r.h));
      if (off > 1.01) diffs.push(`  ${n.id} (${n.kind}) engine ${g.x},${g.y} ${g.w}x${g.h}  qt ${r.x},${r.y} ${r.w}x${r.h}`);
    }
    n.children.forEach((c) => walk(c, hidden));
  };
  walk(root, false);
  if (diffs.length) { bad++; failures.push(`#${i} ${root.kind}\n${snippets[i]}\n${diffs.join('\n')}`); }
});
console.log(`${count} trees, ${checked} items compared, ${bad} trees differ`);
if (failures.length) console.log('\n' + failures.slice(0, Number(process.env.SHOW ?? 4)).join('\n\n'));
process.exit(bad ? 1 : 0);
