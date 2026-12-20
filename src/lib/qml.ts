import type { ComponentDef, PropDef, Values } from './types';

export function formatValue(p: PropDef, v: unknown): string {
  switch (p.type) {
    case 'real': {
      const n = Number(v);
      return Number.isInteger(n) ? String(n) : String(+n.toFixed(2));
    }
    case 'int':
      return String(Math.round(Number(v)));
    case 'bool':
      return String(Boolean(v));
    case 'enum':
      return (p.prefix ?? '') + String(v);
    case 'string':
    case 'color':
      return JSON.stringify(String(v));
  }
}

function fill(template: string, def: ComponentDef, values: Values): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const p = def.props.find((x) => x.name === key);
    if (!p) return `{{${key}}}`;
    return formatValue(p, values[key]);
  });
}

/** Resolve `?prop=Value: line` guards, then {{placeholders}}. */
function renderBody(body: string, def: ComponentDef, values: Values): string[] {
  const out: string[] = [];
  for (const raw of body.replace(/\s+$/, '').split('\n')) {
    const m = raw.match(/^(\s*)\?(\w+)(!?=)([\w.]+):\s?(.*)$/);
    if (m) {
      const [, indent, key, op, want, rest] = m;
      const equal = String(values[key]) === want;
      if ((op === '=') !== equal) continue;
      out.push(fill(indent + rest, def, values));
    } else {
      out.push(fill(raw, def, values));
    }
  }
  return out;
}

export function isDefault(p: PropDef, v: unknown): boolean {
  if (p.always || p.qt === undefined) return false;
  return String(p.qt) === String(v);
}

/** The minimal snippet: only properties that differ from Qt's defaults. */
export function snippet(def: ComponentDef, values: Values): string {
  const lines: string[] = [`${def.opener ? fill(def.opener, def, values) : def.name} {`];
  if (def.head) for (const l of renderBody(def.head, def, values)) lines.push(l === '' ? '' : '    ' + l);
  for (const p of def.props) {
    if (p.virtual || isDefault(p, values[p.name])) continue;
    lines.push(`    ${p.name}: ${formatValue(p, values[p.name])}`);
  }
  if (def.body) {
    const body = renderBody(def.body, def, values);
    if (body.length && lines.length > 1 && body[0].trim() !== '') lines.push('');
    for (const l of body) lines.push(l === '' ? '' : '    ' + l);
  }
  lines.push('}');
  return lines.join('\n');
}

export function imports(def: ComponentDef): string {
  const mods = def.imports ?? ['QtQuick', def.module];
  return [...new Set(mods)].map((m) => `import ${m}`).join('\n');
}

export function fullExample(def: ComponentDef, values: Values): string {
  const snip = snippet(def, values);
  if (def.example) {
    return fill(def.example, def, values).replace(/^(\s*)\{\{snippet\}\}/m, (_, indent: string) =>
      snip
        .split('\n')
        .map((l) => (l ? indent + l : l))
        .join('\n'),
    );
  }
  const indented = snip
    .split('\n')
    .map((l, i) => (i === 0 ? '    ' + l : l ? '    ' + l : l))
    .join('\n')
    .replace(/^(\s{4}\w+ \{)/, '$1\n        anchors.centerIn: parent');
  return `${imports(def)}

ApplicationWindow {
    width: 640
    height: 480
    visible: true
    title: "${def.name} demo"

${indented}
}`;
}
