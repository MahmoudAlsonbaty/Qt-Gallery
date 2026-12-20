// Building and editing lab trees.

import type { Values } from '../lib/types';
import { defaults, isContainer, propsFor, uniqueId, type Kind, type LNode } from './kinds.ts';

export interface Spec {
  kind: string;
  props?: Values;
  children?: Spec[];
}

const COLORS = ['#41cd52', '#5aa8ff', '#ff7ab6', '#f5b544', '#a58bff', '#4dd4c6', '#ff8a5c'];

export function walk(n: LNode, f: (n: LNode, parent: LNode | undefined) => void, parent?: LNode) {
  f(n, parent);
  for (const c of n.children) walk(c, f, n);
}

export function ids(root: LNode) {
  const s = new Set<string>();
  walk(root, (n) => s.add(n.id));
  return s;
}

function maxUid(root: LNode) {
  let m = 0;
  walk(root, (n) => (m = Math.max(m, n.uid)));
  return m;
}

function rectCount(root: LNode) {
  let k = 0;
  walk(root, (n) => n.kind === 'Rectangle' && k++);
  return k;
}

/** Build a tree from a page's starter spec. Deterministic, so server and client agree. */
export function build(spec: Spec): LNode {
  let uid = 1;
  let colour = 0;
  const taken = new Set<string>();
  const make = (s: Spec, parent: Kind | undefined): LNode => {
    const kind = s.kind as Kind;
    const props = { ...defaults(kind, parent), ...(s.props ?? {}) };
    if (kind === 'Rectangle' && !s.props?.color) props.color = COLORS[colour++ % COLORS.length];
    const id = typeof s.props?.id === 'string' ? (s.props.id as string) : uniqueId(kind, taken);
    delete props.id;
    taken.add(id);
    const n: LNode = { uid: uid++, kind, id, props, children: [] };
    n.children = (s.children ?? []).map((c) => make(c, kind));
    return n;
  };
  return make(spec, undefined);
}

export function find(root: LNode, uid: number): { node: LNode; parent?: LNode } | undefined {
  let hit: { node: LNode; parent?: LNode } | undefined;
  walk(root, (n, p) => {
    if (n.uid === uid) hit = { node: n, parent: p };
  });
  return hit;
}

export function count(root: LNode) {
  let k = 0;
  walk(root, () => k++);
  return k;
}

/** A new node of `kind` for `parent`. */
export function create(root: LNode, kind: Kind, parent: LNode): LNode {
  const props = defaults(kind, parent.kind);
  if (kind === 'Rectangle') props.color = COLORS[rectCount(root) % COLORS.length];
  const n: LNode = { uid: maxUid(root) + 1, kind, id: uniqueId(kind, ids(root)), props, children: [] };
  // A new container comes with two items, so it shows what it does.
  if (isContainer(kind)) {
    for (let i = 0; i < 2; i++) {
      const c: LNode = { uid: n.uid + 1 + i, kind: 'Rectangle', id: '', props: defaults('Rectangle', kind), children: [] };
      c.props.color = COLORS[(rectCount(root) + 1 + i) % COLORS.length];
      if (kind === 'RowLayout' || kind === 'ColumnLayout' || kind === 'GridLayout' || kind === 'StackLayout') {
        c.props.implicitWidth = 40;
        c.props.implicitHeight = 30;
      } else {
        c.props.width = 40;
        c.props.height = 30;
      }
      n.children.push(c);
    }
    const taken = ids(root);
    taken.add(n.id);
    for (const c of n.children) {
      c.id = uniqueId('Rectangle', taken);
      taken.add(c.id);
    }
  }
  return n;
}

/** A copy with fresh uids and ids. */
export function clone(root: LNode, n: LNode): LNode {
  let uid = maxUid(root);
  const taken = ids(root);
  const copy = (x: LNode): LNode => {
    const id = uniqueId(x.kind, taken);
    taken.add(id);
    return { uid: ++uid, kind: x.kind, id, props: { ...x.props }, children: x.children.map(copy) };
  };
  return copy(n);
}

/** Remove a node, and clear anchors that pointed at it. */
export function remove(root: LNode, uid: number) {
  const hit = find(root, uid);
  if (!hit?.parent) return;
  const gone = hit.node.id;
  hit.parent.children = hit.parent.children.filter((c) => c.uid !== uid);
  for (const s of hit.parent.children) {
    for (const [k, v] of Object.entries(s.props)) {
      if (k.startsWith('anchors.') && typeof v === 'string' && v.split('.')[0] === gone) s.props[k] = 'none';
    }
  }
}

export function move(root: LNode, uid: number, by: -1 | 1) {
  const hit = find(root, uid);
  if (!hit?.parent) return;
  const list = hit.parent.children;
  const i = list.findIndex((c) => c.uid === uid);
  const j = i + by;
  if (j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
}

/** The property list for a node where it sits. */
export function defsFor(root: LNode, uid: number) {
  const hit = find(root, uid);
  if (!hit) return [];
  const sibs = hit.parent ? hit.parent.children.filter((c) => c.uid !== uid).map((c) => c.id) : [];
  return propsFor(hit.node.kind, hit.parent?.kind, sibs);
}
