// What can go into the layout lab: the item types, their own properties, and the
// properties a child gets from its parent (Layout.* in a layout, anchors.* in a plain Item).
// The engine (engine.ts) reads these values; codegen.ts writes them out as QML.

import type { PropDef, Values } from '../lib/types';

export type LeafKind = 'Rectangle' | 'Item' | 'Label' | 'Button' | 'TextField' | 'Slider' | 'CheckBox';
export type LayoutKind = 'RowLayout' | 'ColumnLayout' | 'GridLayout' | 'StackLayout';
export type PositionerKind = 'Row' | 'Column' | 'Grid' | 'Flow';
/** The root of the Anchors page: a plain Item whose children are placed with anchors. */
export type FreeKind = 'Anchors';
export type Kind = LeafKind | LayoutKind | PositionerKind | FreeKind;

export interface LNode {
  uid: number;
  kind: Kind;
  id: string;
  props: Values;
  children: LNode[];
}

export const LEAVES: LeafKind[] = ['Rectangle', 'Item', 'Label', 'Button', 'TextField', 'Slider', 'CheckBox'];
export const CONTAINERS: (LayoutKind | PositionerKind)[] = ['RowLayout', 'ColumnLayout', 'GridLayout', 'StackLayout', 'Row', 'Column', 'Grid', 'Flow'];

export const isLayout = (k: Kind): k is LayoutKind => k === 'RowLayout' || k === 'ColumnLayout' || k === 'GridLayout' || k === 'StackLayout';
export const isPositioner = (k: Kind): k is PositionerKind => k === 'Row' || k === 'Column' || k === 'Grid' || k === 'Flow';
export const isContainer = (k: Kind) => isLayout(k) || isPositioner(k) || k === 'Anchors';
export const isControl = (k: Kind) => k === 'Label' || k === 'Button' || k === 'TextField' || k === 'Slider' || k === 'CheckBox';

/** The QML type a kind is written as. */
export const qmlType = (k: Kind) => (k === 'Anchors' ? 'Item' : k);

export const UNSET = -1;
const INF = Number.POSITIVE_INFINITY;
export { INF };

const p = (d: PropDef): PropDef => d;

// ---------------------------------------------------------------- own properties

const PADDING: PropDef[] = [
  p({ name: 'padding', type: 'int', default: 0, qt: 0, min: 0, max: 40, group: 'Padding', doc: 'Space between the edge and the children, on every side.' }),
  p({ name: 'leftPadding', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 40, group: 'Padding', doc: '-1 = not set: uses `padding`.' }),
  p({ name: 'rightPadding', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 40, group: 'Padding', doc: '-1 = not set: uses `padding`.' }),
  p({ name: 'topPadding', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 40, group: 'Padding', doc: '-1 = not set: uses `padding`.' }),
  p({ name: 'bottomPadding', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 40, group: 'Padding', doc: '-1 = not set: uses `padding`.' }),
];
const DIRECTION = p({
  name: 'layoutDirection', type: 'enum', default: 'LeftToRight', qt: 'LeftToRight', options: ['LeftToRight', 'RightToLeft'], prefix: 'Qt.',
  doc: 'RightToLeft mirrors the order, for right-to-left languages.',
});

const OWN: Record<Kind, PropDef[]> = {
  Rectangle: [
    p({ name: 'color', type: 'color', default: '#41cd52', always: true, doc: 'Fill colour.' }),
    p({ name: 'radius', type: 'int', default: 0, qt: 0, min: 0, max: 40, doc: 'Corner radius. Has no effect on layout.' }),
  ],
  Item: [],
  Label: [p({ name: 'text', type: 'string', default: 'Label', always: true, doc: 'Longer text, larger implicitWidth.' })],
  Button: [p({ name: 'text', type: 'string', default: 'Button', always: true, doc: 'Longer text makes the implicitWidth grow past the 100 px background.' })],
  TextField: [p({ name: 'placeholderText', type: 'string', default: 'Type here', qt: '', doc: 'The background is 200 px wide, so short text has no effect on size.' })],
  Slider: [p({ name: 'value', type: 'real', default: 0.5, qt: 0, min: 0, max: 1, step: 0.01, doc: 'Handle position.' })],
  CheckBox: [p({ name: 'text', type: 'string', default: 'CheckBox', always: true, doc: 'The label next to the box.' })],
  RowLayout: [
    p({ name: 'spacing', type: 'int', default: 5, qt: 5, min: 0, max: 40, doc: 'The gap between neighbouring cells. Hidden children get no gap.' }),
    DIRECTION,
    p({ name: 'uniformCellSizes', type: 'bool', default: false, qt: false, since: '6.6', doc: 'Every cell gets the same width, whatever its item wants.' }),
  ],
  ColumnLayout: [
    p({ name: 'spacing', type: 'int', default: 5, qt: 5, min: 0, max: 40, doc: 'The gap between neighbouring cells. Hidden children get no gap.' }),
    p({ name: 'uniformCellSizes', type: 'bool', default: false, qt: false, since: '6.6', doc: 'Every cell gets the same height, whatever its item wants.' }),
  ],
  GridLayout: [
    p({ name: 'columns', type: 'int', default: 3, qt: UNSET, min: -1, max: 8, doc: 'How many columns before wrapping to a new row (flow LeftToRight). -1 = no limit: everything goes on one row.' }),
    p({ name: 'rows', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 8, doc: 'How many rows before wrapping to a new column (flow TopToBottom). -1 = no limit.' }),
    p({ name: 'flow', type: 'enum', default: 'LeftToRight', qt: 'LeftToRight', options: ['LeftToRight', 'TopToBottom'], prefix: 'GridLayout.', doc: 'Fill rows first, or columns first.' }),
    p({ name: 'columnSpacing', type: 'int', default: 5, qt: 5, min: 0, max: 40, doc: 'The gap between columns.' }),
    p({ name: 'rowSpacing', type: 'int', default: 5, qt: 5, min: 0, max: 40, doc: 'The gap between rows.' }),
    DIRECTION,
    p({ name: 'uniformCellWidths', type: 'bool', default: false, qt: false, since: '6.6', doc: 'All columns get the same width.' }),
    p({ name: 'uniformCellHeights', type: 'bool', default: false, qt: false, since: '6.6', doc: 'All rows get the same height.' }),
  ],
  StackLayout: [
    p({ name: 'currentIndex', type: 'int', default: 0, qt: 0, min: 0, max: 9, doc: 'Which child is shown. The others are hidden but keep their place in the stack.' }),
  ],
  Row: [
    p({ name: 'spacing', type: 'int', default: 6, qt: 0, min: 0, max: 40, doc: 'The gap between items. Hidden and zero-sized items get no gap.' }),
    DIRECTION,
    ...PADDING,
  ],
  Column: [p({ name: 'spacing', type: 'int', default: 6, qt: 0, min: 0, max: 40, doc: 'The gap between items. Hidden and zero-sized items get no gap.' }), ...PADDING],
  Grid: [
    p({ name: 'columns', type: 'int', default: 3, qt: UNSET, min: -1, max: 8, doc: '-1 = not set. With neither columns nor rows set, a Grid has 4 columns.' }),
    p({ name: 'rows', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 8, doc: '-1 = not set: as many as needed.' }),
    p({ name: 'flow', type: 'enum', default: 'LeftToRight', qt: 'LeftToRight', options: ['LeftToRight', 'TopToBottom'], prefix: 'Grid.', doc: 'Fill rows first, or columns first.' }),
    p({ name: 'spacing', type: 'int', default: 6, qt: 0, min: 0, max: 40, doc: 'The gap between rows and between columns.' }),
    p({ name: 'rowSpacing', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 40, doc: '-1 = not set: uses `spacing`.' }),
    p({ name: 'columnSpacing', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 40, doc: '-1 = not set: uses `spacing`.' }),
    p({ name: 'horizontalItemAlignment', type: 'enum', default: 'AlignLeft', qt: 'AlignLeft', options: ['AlignLeft', 'AlignHCenter', 'AlignRight'], prefix: 'Grid.', doc: 'Where an item sits in a column wider than itself.' }),
    p({ name: 'verticalItemAlignment', type: 'enum', default: 'AlignTop', qt: 'AlignTop', options: ['AlignTop', 'AlignVCenter', 'AlignBottom'], prefix: 'Grid.', doc: 'Where an item sits in a row taller than itself.' }),
    DIRECTION,
    ...PADDING,
  ],
  Flow: [
    p({ name: 'flow', type: 'enum', default: 'LeftToRight', qt: 'LeftToRight', options: ['LeftToRight', 'TopToBottom'], prefix: 'Flow.', doc: 'LeftToRight wraps at the width; TopToBottom wraps at the height.' }),
    p({ name: 'spacing', type: 'int', default: 6, qt: 0, min: 0, max: 40, doc: 'The gap between items, and between lines.' }),
    DIRECTION,
    ...PADDING,
  ],
  Anchors: [],
};

// ---------------------------------------------------------------- size properties

/** width / height for an item that is not managed by a layout. -1 = use the implicit size. */
function sizeProps(kind: Kind, root: boolean): PropDef[] {
  const rect = kind === 'Rectangle';
  const item = kind === 'Item';
  const dw = rect ? 60 : item ? 40 : UNSET;
  const dh = rect ? 40 : item ? 40 : UNSET;
  const free = kind === 'Anchors';
  const doc = rect || item || free
    ? 'An explicit size. Rectangles and Items have no implicit size, so without one they are 0 × 0.'
    : '-1 = not set: the item uses its implicit size, which comes from its content.';
  const max = root ? 720 : 400;
  return [
    p({ name: 'width', type: 'int', default: free ? 400 : dw, qt: free ? undefined : UNSET, always: free, min: free ? 40 : -1, max, group: 'Size', doc }),
    p({ name: 'height', type: 'int', default: free ? 240 : dh, qt: free ? undefined : UNSET, always: free, min: free ? 40 : -1, max: root ? 480 : 300, group: 'Size', doc }),
  ];
}

/** In a layout a Rectangle or Item should say what size it would like with implicitWidth / implicitHeight. */
function implicitProps(kind: Kind): PropDef[] {
  if (kind !== 'Rectangle' && kind !== 'Item') return [];
  const rect = kind === 'Rectangle';
  return [
    p({ name: 'implicitWidth', type: 'int', default: rect ? 60 : 0, qt: 0, min: 0, max: 400, group: 'Size', doc: 'The width the item would like. A layout uses it as the preferred width unless Layout.preferredWidth is set.' }),
    p({ name: 'implicitHeight', type: 'int', default: rect ? 40 : 0, qt: 0, min: 0, max: 300, group: 'Size', doc: 'The height the item would like.' }),
  ];
}

const VISIBLE = p({ name: 'visible', type: 'bool', default: true, qt: true, group: 'Item', doc: 'A hidden item takes no space: layouts and positioners skip it, spacing included.' });

// ---------------------------------------------------------------- attached properties

function layoutAttached(parent: LayoutKind, child: Kind): PropDef[] {
  const stack = parent === 'StackLayout';
  // In a StackLayout, and for a layout inside a layout, fill defaults to true.
  const fill = stack || isLayout(child);
  const G = 'Layout';
  const list: PropDef[] = [
    p({ name: 'Layout.fillWidth', type: 'bool', default: fill, qt: fill, group: G, doc: 'Take extra width, and give it back when space is short. Without it the item stays at its preferred width, and minimum/maximum do nothing.' }),
    p({ name: 'Layout.fillHeight', type: 'bool', default: fill, qt: fill, group: G, doc: 'The same for height.' }),
    p({ name: 'Layout.preferredWidth', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 400, group: G, doc: '-1 = not set: the implicitWidth is used. The size the item gets when there is exactly enough room.' }),
    p({ name: 'Layout.preferredHeight', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 300, group: G, doc: '-1 = not set: the implicitHeight is used.' }),
    p({ name: 'Layout.minimumWidth', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 400, group: G, doc: 'How narrow a fillWidth item can be squeezed. -1 = not set (0, or the minimum of a child layout).' }),
    p({ name: 'Layout.minimumHeight', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 300, group: G, doc: 'How short a fillHeight item can be squeezed.' }),
    p({ name: 'Layout.maximumWidth', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 400, group: G, doc: 'How wide a fillWidth item can grow. -1 = not set (no limit).' }),
    p({ name: 'Layout.maximumHeight', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 300, group: G, doc: 'How tall a fillHeight item can grow.' }),
  ];
  if (!stack) {
    list.push(
      p({ name: 'Layout.alignment.h', type: 'enum', default: 'default', qt: 'default', options: ['default', 'AlignLeft', 'AlignHCenter', 'AlignRight'], virtual: true, group: G, doc: 'Where the item sits in a cell wider than itself. The default is left.' }),
      p({ name: 'Layout.alignment.v', type: 'enum', default: 'default', qt: 'default', options: ['default', 'AlignTop', 'AlignVCenter', 'AlignBottom'], virtual: true, group: G, doc: 'Where the item sits in a cell taller than itself. The default is vertically centred.' }),
      p({ name: 'Layout.margins', type: 'int', default: 0, qt: 0, min: 0, max: 40, group: 'Margins', doc: 'Space around the item, inside its cell. It adds to the cell size, and to spacing.' }),
      p({ name: 'Layout.leftMargin', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 40, group: 'Margins', doc: '-1 = not set: uses Layout.margins.' }),
      p({ name: 'Layout.topMargin', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 40, group: 'Margins' }),
      p({ name: 'Layout.rightMargin', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 40, group: 'Margins' }),
      p({ name: 'Layout.bottomMargin', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 40, group: 'Margins' }),
      p({ name: 'Layout.horizontalStretchFactor', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 10, since: '6.5', group: 'Stretch', doc: 'Share extra width by ratio between fillWidth items. -1 = not set. Once any item sets one, fill items without one get nothing extra.' }),
      p({ name: 'Layout.verticalStretchFactor', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 10, since: '6.5', group: 'Stretch', doc: 'The same for extra height.' }),
    );
  }
  if (parent === 'GridLayout') {
    list.push(
      p({ name: 'Layout.row', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 8, group: 'Cell', doc: '-1 = not set: the next free cell. Set only column (or only row) and the other one is 0.' }),
      p({ name: 'Layout.column', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 8, group: 'Cell', doc: '-1 = not set. A column at or past `columns` is ignored.' }),
      p({ name: 'Layout.rowSpan', type: 'int', default: 1, qt: 1, min: 1, max: 6, group: 'Cell', doc: 'How many rows the item covers.' }),
      p({ name: 'Layout.columnSpan', type: 'int', default: 1, qt: 1, min: 1, max: 6, group: 'Cell', doc: 'How many columns the item covers.' }),
    );
  }
  return list;
}

export const H_LINES = ['left', 'horizontalCenter', 'right'] as const;
export const V_LINES = ['top', 'verticalCenter', 'bottom'] as const;

function anchorOptions(lines: readonly string[], siblings: string[]): string[] {
  const out = ['none'];
  for (const t of ['parent', ...siblings]) for (const l of lines) out.push(`${t}.${l}`);
  return out;
}

function anchorsAttached(siblings: string[]): PropDef[] {
  const G = 'Anchors';
  const targets = ['none', 'parent', ...siblings];
  return [
    p({ name: 'x', type: 'int', default: 0, qt: 0, min: -100, max: 400, group: 'Position', doc: 'Used only when no horizontal anchor is set.' }),
    p({ name: 'y', type: 'int', default: 0, qt: 0, min: -100, max: 300, group: 'Position', doc: 'Used only when no vertical anchor is set.' }),
    p({ name: 'anchors.fill', type: 'enum', default: 'none', qt: 'none', options: targets, group: G, doc: 'Shorthand for left, right, top and bottom to the same item.' }),
    p({ name: 'anchors.centerIn', type: 'enum', default: 'none', qt: 'none', options: targets, group: G, doc: 'Shorthand for horizontalCenter and verticalCenter.' }),
    p({ name: 'anchors.left', type: 'enum', default: 'none', qt: 'none', options: anchorOptions(H_LINES, siblings), group: G }),
    p({ name: 'anchors.right', type: 'enum', default: 'none', qt: 'none', options: anchorOptions(H_LINES, siblings), group: G, doc: 'With left also set, the width comes from the anchors and `width` is ignored.' }),
    p({ name: 'anchors.horizontalCenter', type: 'enum', default: 'none', qt: 'none', options: anchorOptions(H_LINES, siblings), group: G }),
    p({ name: 'anchors.top', type: 'enum', default: 'none', qt: 'none', options: anchorOptions(V_LINES, siblings), group: G }),
    p({ name: 'anchors.bottom', type: 'enum', default: 'none', qt: 'none', options: anchorOptions(V_LINES, siblings), group: G, doc: 'With top also set, the height comes from the anchors.' }),
    p({ name: 'anchors.verticalCenter', type: 'enum', default: 'none', qt: 'none', options: anchorOptions(V_LINES, siblings), group: G }),
    p({ name: 'anchors.margins', type: 'int', default: 0, qt: 0, min: 0, max: 60, group: 'Anchor margins', doc: 'For every edge anchor. Centre anchors use the offsets instead.' }),
    p({ name: 'anchors.leftMargin', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 100, group: 'Anchor margins', doc: '-1 = not set: uses anchors.margins.' }),
    p({ name: 'anchors.rightMargin', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 100, group: 'Anchor margins' }),
    p({ name: 'anchors.topMargin', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 100, group: 'Anchor margins' }),
    p({ name: 'anchors.bottomMargin', type: 'int', default: UNSET, qt: UNSET, min: -1, max: 100, group: 'Anchor margins' }),
    p({ name: 'anchors.horizontalCenterOffset', type: 'int', default: 0, qt: 0, min: -150, max: 150, group: 'Anchor margins' }),
    p({ name: 'anchors.verticalCenterOffset', type: 'int', default: 0, qt: 0, min: -150, max: 150, group: 'Anchor margins' }),
  ];
}

// ---------------------------------------------------------------- putting it together

/** Every property a node has, given where it sits. `parent` is undefined for the root. */
export function propsFor(kind: Kind, parent: Kind | undefined, siblings: string[] = []): PropDef[] {
  const own = OWN[kind];
  if (!parent) return [...own, ...sizeProps(kind, true)];
  if (isLayout(parent)) return [...own, ...implicitProps(kind), ...(parent === 'StackLayout' ? [] : [VISIBLE]), ...layoutAttached(parent, kind)];
  if (parent === 'Anchors') return [...own, ...sizeProps(kind, false), VISIBLE, ...anchorsAttached(siblings)];
  return [...own, ...sizeProps(kind, false), VISIBLE];
}

export function defaults(kind: Kind, parent: Kind | undefined): Values {
  return Object.fromEntries(propsFor(kind, parent).map((d) => [d.name, d.default]));
}

const COLORS = ['#41cd52', '#5aa8ff', '#ff7ab6', '#f5b544', '#a58bff', '#4dd4c6', '#ff8a5c'];
let colorTurn = 0;
export function nextColor() {
  return COLORS[colorTurn++ % COLORS.length];
}

const ID_STEM: Record<Kind, string> = {
  Rectangle: 'rect', Item: 'spacer', Label: 'label', Button: 'button', TextField: 'field', Slider: 'slider', CheckBox: 'check',
  RowLayout: 'row', ColumnLayout: 'column', GridLayout: 'grid', StackLayout: 'stack', Row: 'row', Column: 'column', Grid: 'grid', Flow: 'flow',
  Anchors: 'container',
};

export function uniqueId(kind: Kind, taken: Set<string>) {
  const stem = ID_STEM[kind];
  for (let i = 1; ; i++) if (!taken.has(stem + i)) return stem + i;
}

/** Short description shown in the add palette. */
export const KIND_HINT: Record<Kind, string> = {
  Rectangle: 'A coloured box with a size you set',
  Item: 'Invisible. With fillWidth it is a spacer',
  Label: 'Text: its size follows the text',
  Button: 'At least 100 × 40 in Basic',
  TextField: '200 × 40 in Basic',
  Slider: '200 × 40 in Basic',
  CheckBox: 'Box plus text',
  RowLayout: 'Cells side by side, resized',
  ColumnLayout: 'Cells stacked, resized',
  GridLayout: 'Rows and columns, resized',
  StackLayout: 'One child at a time',
  Row: 'Side by side, never resized',
  Column: 'Stacked, never resized',
  Grid: 'Rows and columns, never resized',
  Flow: 'Wraps like text',
  Anchors: '',
};
