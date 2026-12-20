// Write a lab tree out as QML. Only properties that differ from Qt's defaults are written.

import { formatValue, isDefault } from '../lib/qml.ts';
import { isControl, isLayout, propsFor, qmlType, type Kind, type LNode } from './kinds.ts';

function referencedIds(root: LNode): Set<string> {
  const ids = new Set<string>();
  const walk = (n: LNode) => {
    for (const [k, v] of Object.entries(n.props)) {
      if (k.startsWith('anchors.') && typeof v === 'string' && v !== 'none') {
        const t = v.split('.')[0];
        if (t !== 'parent') ids.add(t);
      }
    }
    n.children.forEach(walk);
  };
  walk(root);
  return ids;
}

function lines(n: LNode, parent: Kind | undefined, siblings: string[], ids: Set<string>, extra: string[] = [], tag = false): string[] {
  const defs = propsFor(n.kind, parent, siblings);
  const body: string[] = [];
  if (ids.has(n.id)) body.push(`id: ${n.id}`);
  if (tag) body.push(`objectName: "${n.uid}"`);
  body.push(...extra);
  let alignH = 'default', alignV = 'default';
  for (const d of defs) {
    const v = n.props[d.name];
    if (d.name === 'Layout.alignment.h') { alignH = String(v ?? 'default'); continue; }
    if (d.name === 'Layout.alignment.v') { alignV = String(v ?? 'default'); continue; }
    if (v === undefined || isDefault(d, v)) continue;
    // -1 means "not set" for these.
    if (d.min === -1 && v === -1) continue;
    if (d.name.startsWith('anchors.') && d.type === 'enum') {
      if (v === 'none') continue;
      body.push(`${d.name}: ${v}`);
      continue;
    }
    body.push(`${d.name}: ${formatValue(d, v)}`);
  }
  if (alignH !== 'default' || alignV !== 'default') {
    body.push(`Layout.alignment: ${[alignH, alignV].filter((a) => a !== 'default').map((a) => 'Qt.' + a).join(' | ')}`);
  }
  const type = qmlType(n.kind);
  const kidIds = n.children.map((c) => c.id);
  const kids = n.children.flatMap((c) => lines(c, n.kind, kidIds.filter((i) => i !== c.id), ids, [], tag));
  if (!kids.length) {
    const one = `${type} { ${body.join('; ')} }`;
    if (!body.length) return [`${type} {}`];
    if (one.length <= 72) return [one];
  }
  const out = [`${type} {`, ...body.map((l) => '    ' + l)];
  if (kids.length) {
    if (body.length) out.push('');
    out.push(...kids.map((l) => (l ? '    ' + l : l)));
  }
  out.push('}');
  return out;
}

export function snippet(root: LNode, extra: string[] = []): string {
  return lines(root, undefined, [], referencedIds(root), extra).join('\n');
}

/** For the engine check: every item carries its uid as objectName. */
export function taggedSnippet(root: LNode): string {
  return lines(root, undefined, [], referencedIds(root), [], true).join('\n');
}

export function importsFor(root: LNode): string {
  const mods = new Set(['QtQuick']);
  const walk = (n: LNode) => {
    if (isControl(n.kind)) mods.add('QtQuick.Controls');
    if (isLayout(n.kind)) mods.add('QtQuick.Layouts');
    n.children.forEach(walk);
  };
  walk(root);
  return [...mods].map((m) => `import ${m}`).join('\n');
}

export function fullExample(root: LNode, title: string): string {
  const snip = snippet(root, ['anchors.centerIn: parent'])
    .split('\n')
    .map((l) => (l ? '    ' + l : l))
    .join('\n');
  const imp = importsFor(root);
  return `${imp.includes('QtQuick.Controls') ? imp : imp + '\nimport QtQuick.Controls'}

ApplicationWindow {
    width: 640
    height: 480
    visible: true
    title: "${title} demo"

${snip}
}`;
}
