// A port of how Qt Quick places items, so the lab can show the result as you edit.
//
// - Layouts (RowLayout, ColumnLayout, GridLayout) follow QGridLayoutEngine, the engine
//   Qt Quick Layouts use: each cell gets a min / preferred / max size, and the space is
//   shared with the same formulas Qt uses (qgridlayoutengine.cpp, calculateGeometries).
// - Positioners (Row, Column, Grid, Flow) never resize their children; they only move them.
// - Anchors resolve item edges against the parent or siblings.
//
// Checked against Qt 6.12 with scripts/check-layout-engine.mjs.

import { INF, UNSET, isLayout, isPositioner, type LNode } from './kinds.ts';

export interface Rect { x: number; y: number; w: number; h: number }
export interface Hint { min: number; pref: number; max: number }

export interface Line { x1: number; y1: number; x2: number; y2: number; label?: string; kind: 'margin' | 'center' }

export interface Geo {
  /** Position and size, relative to the parent node. */
  x: number; y: number; w: number; h: number;
  hidden: boolean;
  /** Why this item is where it is, in short lines. */
  notes: string[];
  /** Size hints as the parent layout saw them (layout children only), margins included. */
  hintW?: Hint; hintH?: Hint;
  fillW?: boolean; fillH?: boolean;
  /** The cell this item was given, relative to the parent node (layout children only). */
  cell?: Rect;
  // Container guides, relative to this node.
  cells?: Rect[];
  gaps?: Rect[];
  pad?: { l: number; t: number; r: number; b: number };
  lines?: Line[];
}

/** Text width in pixels, at a font size in pixels. */
export type Measure = (text: string, px: number) => number;
export type GeoMap = Map<number, Geo>;

const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const set = (v: unknown) => typeof v === 'number' && v >= 0;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const visible = (n: LNode) => n.props.visible !== false;

// ---------------------------------------------------------------- implicit sizes

/**
 * Implicit sizes of the controls in each style, measured with Qt 6.12: a minimum, plus the
 * text width and the padding around it. Rectangle and Item have no implicit size of their own.
 */
export const METRICS = {
  Basic: { font: 12, label: 14, button: [100, 16, 40], field: [200, 40], slider: [200, 40], check: [46, 40] },
  Material: { font: 14, label: 16, button: [64, 48, 52], field: [120, 56], slider: [200, 48], check: [42, 48] },
  Universal: { font: 15, label: 20, button: [32, 16, 32], field: [60, 32], slider: [200, 36], check: [40, 32] },
  Fusion: { font: 12, label: 14, button: [80, 8, 24], field: [120, 24], slider: [160, 13], check: [32, 26] },
} as const;
export type StyleName = keyof typeof METRICS;

function leafImplicit(n: LNode, m: Measure, style: StyleName): { w: number; h: number } {
  const P = n.props;
  const M = METRICS[style];
  const text = (v: unknown) => Math.ceil(m(String(v ?? ''), M.font));
  switch (n.kind) {
    case 'Rectangle':
    case 'Item':
      return { w: num(P.implicitWidth), h: num(P.implicitHeight) };
    case 'Label':
      return { w: text(P.text), h: M.label };
    case 'Button':
      return { w: Math.max(M.button[0], text(P.text) + M.button[1]), h: M.button[2] };
    case 'TextField':
      // The placeholder text doesn't count toward a TextField's implicit width.
      return { w: M.field[0], h: M.field[1] };
    case 'Slider':
      return { w: M.slider[0], h: M.slider[1] };
    case 'CheckBox':
      return { w: text(P.text) + M.check[0], h: M.check[1] };
    default:
      return { w: 0, h: 0 };
  }
}

class Engine {
  out: GeoMap = new Map();
  private hintCache = new Map<string, { w: Hint; h: Hint }>();
  private m: Measure;
  private style: StyleName;
  constructor(m: Measure, style: StyleName) { this.m = m; this.style = style; }

  /** The size an item has when nothing resizes it: explicit width/height, or else implicit. */
  natural(n: LNode): { w: number; h: number } {
    const imp = this.implicit(n);
    return { w: set(n.props.width) ? num(n.props.width) : imp.w, h: set(n.props.height) ? num(n.props.height) : imp.h };
  }

  implicit(n: LNode): { w: number; h: number } {
    if (isLayout(n.kind)) {
      const h = this.containerHints(n);
      return { w: h.w.pref, h: h.h.pref };
    }
    if (isPositioner(n.kind)) {
      // A Flow with a set width wraps, and grows taller.
      const r = this.positioner(n, set(n.props.width) ? num(n.props.width) : undefined, set(n.props.height) ? num(n.props.height) : undefined, false);
      return { w: r.w, h: r.h };
    }
    if (n.kind === 'Anchors') return { w: num(n.props.width), h: num(n.props.height) };
    return leafImplicit(n, this.m, this.style);
  }

  // ---------------------------------------------------------------- layout size hints

  /** One child's hints along one axis, as its parent layout sees them. Margins included. */
  childHint(n: LNode, axis: 'w' | 'h') {
    const A = axis === 'w' ? 'Width' : 'Height';
    const P = n.props;
    let min = 0, pref: number, max = INF;
    if (isLayout(n.kind)) {
      const ch = this.containerHints(n)[axis];
      min = ch.min; pref = ch.pref; max = ch.max;
    } else {
      pref = this.implicit(n)[axis];
    }
    if (set(P[`Layout.minimum${A}`])) min = num(P[`Layout.minimum${A}`]);
    if (set(P[`Layout.maximum${A}`])) max = num(P[`Layout.maximum${A}`]);
    if (set(P[`Layout.preferred${A}`])) pref = num(P[`Layout.preferred${A}`]);
    // When minimum and maximum disagree, Qt keeps the maximum.
    if (min > max) min = max;
    const rawPref = pref;
    pref = clamp(pref, min, max);
    const fill = Boolean(P[`Layout.fill${A}`]);
    const notes: string[] = [];
    if (rawPref !== pref) notes.push(`preferred ${A.toLowerCase()} ${rawPref} clamped to ${pref} by minimum/maximum`);
    if (!fill) {
      if (set(P[`Layout.minimum${A}`]) || set(P[`Layout.maximum${A}`]))
        notes.push(`minimum/maximum${A} only limit the preferred size: without fill${A} the item never stretches or shrinks`);
      min = max = pref;
    }
    const [m1, m2] = this.margins(n, axis);
    const sf = P[axis === 'w' ? 'Layout.horizontalStretchFactor' : 'Layout.verticalStretchFactor'];
    return {
      hint: { min: min + m1 + m2, pref: pref + m1 + m2, max: max + m1 + m2 },
      fill,
      // 0 counts as not set.
      stretch: num(sf, -1) > 0 ? num(sf) : -1,
      m1, m2, notes,
    };
  }

  margins(n: LNode, axis: 'w' | 'h'): [number, number] {
    const P = n.props;
    const all = num(P['Layout.margins']);
    const side = (k: string) => (set(P[k]) ? num(P[k]) : all);
    return axis === 'w' ? [side('Layout.leftMargin'), side('Layout.rightMargin')] : [side('Layout.topMargin'), side('Layout.bottomMargin')];
  }

  /** A layout's own min / preferred / max, from its children. */
  containerHints(n: LNode): { w: Hint; h: Hint } {
    const key = String(n.uid);
    const hit = this.hintCache.get(key);
    if (hit) return hit;
    let res: { w: Hint; h: Hint };
    if (n.kind === 'StackLayout') {
      // A StackLayout sets its children's visibility itself, so every child counts.
      const kids = n.children.map((c) => ({ w: this.childHint(c, 'w').hint, h: this.childHint(c, 'h').hint }));
      const agg = (a: 'w' | 'h'): Hint => ({
        min: Math.max(0, ...kids.map((k) => k[a].min)),
        pref: Math.max(0, ...kids.map((k) => k[a].pref)),
        max: kids.length ? Math.max(...kids.map((k) => k[a].max)) : INF,
      });
      res = { w: agg('w'), h: agg('h') };
    } else {
      const g = this.grid(n);
      const sum = (cells: Cell[], spacing: number): Hint => {
        const used = cells.filter((c) => !c.ignored);
        const gaps = Math.max(0, used.length - 1) * spacing;
        return {
          min: used.reduce((s, c) => s + c.min, 0) + gaps,
          pref: used.reduce((s, c) => s + c.pref, 0) + gaps,
          max: used.reduce((s, c) => s + c.max, 0) + gaps,
        };
      };
      res = { w: sum(g.cols, g.colSpacing), h: sum(g.rows, g.rowSpacing) };
    }
    this.hintCache.set(key, res);
    return res;
  }

  // ---------------------------------------------------------------- grid model

  grid(n: LNode) {
    const P = n.props;
    const kids = n.children.filter(visible);
    type Placed = { node: LNode; row: number; col: number; rowSpan: number; colSpan: number };
    const placed: Placed[] = [];
    if (n.kind === 'RowLayout') kids.forEach((c, i) => placed.push({ node: c, row: 0, col: i, rowSpan: 1, colSpan: 1 }));
    else if (n.kind === 'ColumnLayout') kids.forEach((c, i) => placed.push({ node: c, row: i, col: 0, rowSpan: 1, colSpan: 1 }));
    else placed.push(...placeGrid(kids, num(P.columns, UNSET), num(P.rows, UNSET), P.flow === 'TopToBottom'));

    const nCols = Math.max(0, ...placed.map((p) => p.col + p.colSpan));
    const nRows = Math.max(0, ...placed.map((p) => p.row + p.rowSpan));
    const hints = new Map(placed.map((p) => [p.node.uid, { w: this.childHint(p.node, 'w'), h: this.childHint(p.node, 'h') }]));
    const colSpacing = n.kind === 'GridLayout' ? num(P.columnSpacing, 5) : num(P.spacing, 5);
    const rowSpacing = n.kind === 'GridLayout' ? num(P.rowSpacing, 5) : num(P.spacing, 5);
    const uniformW = n.kind === 'GridLayout' ? Boolean(P.uniformCellWidths) : n.kind === 'RowLayout' && Boolean(P.uniformCellSizes);
    const uniformH = n.kind === 'GridLayout' ? Boolean(P.uniformCellHeights) : n.kind === 'ColumnLayout' && Boolean(P.uniformCellSizes);

    const build = (count: number, axis: 'w' | 'h', spacing: number, uniform: boolean): Cell[] => {
      const cells: Cell[] = Array.from({ length: count }, () => ({ min: 0, pref: 0, max: 0, stretch: -1, explicit: false, ignored: true, single: false }));
      for (const p of placed) {
        const start = axis === 'w' ? p.col : p.row;
        const span = axis === 'w' ? p.colSpan : p.rowSpan;
        for (let i = start; i < start + span; i++) cells[i].ignored = false;
        if (span !== 1) continue;
        const h = hints.get(p.node.uid)![axis];
        const c = cells[start];
        if (!c.single) {
          c.min = h.hint.min; c.pref = h.hint.pref; c.max = h.hint.max; c.single = true;
        } else {
          c.min = Math.max(c.min, h.hint.min); c.pref = Math.max(c.pref, h.hint.pref); c.max = Math.max(c.max, h.hint.max);
        }
        if (h.stretch >= 0) { c.stretch = c.explicit ? Math.max(c.stretch, h.stretch) : h.stretch; c.explicit = true; }
      }
      // Items that span several cells push their size into those cells, shared out with the
      // same rules as space (QGridLayoutRowData::distributeMultiCells).
      for (const p of placed) {
        const start = axis === 'w' ? p.col : p.row;
        const span = axis === 'w' ? p.colSpan : p.rowSpan;
        if (span === 1) continue;
        const ih = hints.get(p.node.uid)![axis];
        const h = ih.hint;
        const range = cells.slice(start, start + span).filter((c) => !c.ignored);
        const inner = (range.length - 1) * spacing;
        const snapshot = range.map((c) => ({ ...c }));
        const extras = range.map(() => ({ min: 0, pref: 0, max: 0 }));
        for (const k of ['min', 'pref', 'max'] as const) {
          const have = snapshot.reduce((s, c) => s + c[k], 0) + inner;
          if (h[k] <= have) continue;
          const sizes = h[k] === INF ? range.map(() => INF) : distribute(snapshot, h[k] - inner);
          sizes.forEach((v, i) => (extras[i][k] = v));
        }
        range.forEach((c, i) => {
          const e = extras[i];
          c.min = Math.max(c.min, e.min);
          c.max = Math.max(c.max, e.max);
          c.pref = clamp(Math.max(c.pref, e.pref), c.min, c.max);
          if (ih.stretch > 0) { c.stretch = c.explicit ? Math.max(c.stretch, ih.stretch) : ih.stretch; c.explicit = true; }
        });
      }
      for (const c of cells) {
        c.pref = Math.max(c.pref, c.min);
        c.max = Math.max(c.max, c.pref);
      }
      if (uniform) {
        // Qt 6.6+: every cell shares one minimum (the largest) and one maximum (the smallest,
        // but never below that minimum). Preferred sizes are clamped into that range, and the
        // final space is split evenly (see place()).
        const used = cells.filter((c) => !c.ignored);
        const uMin = Math.max(0, ...used.map((c) => c.min));
        const uMax = Math.max(uMin, Math.min(...used.map((c) => c.max)));
        for (const c of used) { c.min = uMin; c.max = uMax; c.pref = clamp(c.pref, uMin, uMax); c.uniform = true; }
      }
      return cells;
    };
    return {
      placed, hints, colSpacing, rowSpacing,
      cols: build(nCols, 'w', colSpacing, uniformW),
      rows: build(nRows, 'h', rowSpacing, uniformH),
    };
  }

  // ---------------------------------------------------------------- arranging

  /** Place n's children inside a w × h box, recursively. */
  arrange(n: LNode, w: number, h: number) {
    if (isLayout(n.kind)) n.kind === 'StackLayout' ? this.stack(n, w, h) : this.layout(n, w, h);
    else if (isPositioner(n.kind)) this.positioner(n, w, h, true);
    else if (n.kind === 'Anchors') this.anchors(n, w, h);
  }

  private hide(n: LNode, note?: string) {
    this.out.set(n.uid, { x: 0, y: 0, w: 0, h: 0, hidden: true, notes: note ? [note] : [] });
    for (const c of n.children) this.hide(c);
  }

  private layout(n: LNode, W: number, H: number) {
    const g = this.grid(n);
    const self = this.out.get(n.uid)!;
    const colPos = place(g.cols, W, g.colSpacing);
    const rowPos = place(g.rows, H, g.rowSpacing);
    const rtl = n.kind !== 'ColumnLayout' && n.props.layoutDirection === 'RightToLeft';
    const mirror = (r: Rect): Rect => (rtl ? { ...r, x: W - r.x - r.w } : r);

    self.cells = [];
    self.gaps = [];
    for (let r = 0; r < g.rows.length; r++) {
      for (let c = 0; c < g.cols.length; c++) {
        if (g.cols[c].ignored || g.rows[r].ignored) continue;
        if (!g.placed.some((p) => r >= p.row && r < p.row + p.rowSpan && c >= p.col && c < p.col + p.colSpan)) continue;
        self.cells.push(snap(mirror({ x: colPos[c].x, y: rowPos[r].x, w: colPos[c].w, h: rowPos[r].w })));
      }
    }
    // Spacing strips between used cells.
    const used = (cs: Cell[]) => cs.map((c, i) => (c.ignored ? -1 : i)).filter((i) => i >= 0);
    const uc = used(g.cols), ur = used(g.rows);
    for (let i = 0; i + 1 < uc.length; i++) {
      const a = colPos[uc[i]], b = colPos[uc[i + 1]];
      if (b.x - (a.x + a.w) > 0) self.gaps.push(snap(mirror({ x: a.x + a.w, y: 0, w: b.x - a.x - a.w, h: Math.max(H, 0) })));
    }
    for (let i = 0; i + 1 < ur.length; i++) {
      const a = rowPos[ur[i]], b = rowPos[ur[i + 1]];
      if (b.x - (a.x + a.w) > 0) self.gaps.push(snap({ x: 0, y: a.x + a.w, w: Math.max(W, 0), h: b.x - a.x - a.w }));
    }

    for (const c of n.children) if (!visible(c)) this.hide(c, 'visible: false, so the layout skips it');

    for (const p of g.placed) {
      const hw = g.hints.get(p.node.uid)!.w;
      const hh = g.hints.get(p.node.uid)!.h;
      const cx = colPos[p.col].x, cy = rowPos[p.row].x;
      const last = colPos[p.col + p.colSpan - 1], lastR = rowPos[p.row + p.rowSpan - 1];
      const cell: Rect = { x: cx, y: cy, w: last.x + last.w - cx, h: lastR.x + lastR.w - cy };
      const fit = (start: number, size: number, h: typeof hw, align: unknown, lead: string, center: string, trail: string, dflt: string) => {
        const avail = size - h.m1 - h.m2;
        const s = h.fill ? clamp(avail, h.hint.min - h.m1 - h.m2, h.hint.max - h.m1 - h.m2) : h.hint.pref - h.m1 - h.m2;
        const a = align === 'default' || align === undefined ? dflt : String(align);
        const off = a === lead ? 0 : a === center ? (avail - s) / 2 : a === trail ? avail - s : 0;
        return { pos: start + h.m1 + off, size: s };
      };
      // RightToLeft mirrors the cell and the horizontal alignment, but not the margins.
      const mc = mirror(cell);
      const ah = p.node.props['Layout.alignment.h'];
      const ahm = !rtl ? ah : ah === 'AlignRight' ? 'AlignLeft' : ah === 'AlignHCenter' ? 'AlignHCenter' : 'AlignRight';
      const fx = fit(mc.x, mc.w, hw, ahm, 'AlignLeft', 'AlignHCenter', 'AlignRight', 'AlignLeft');
      const fy = fit(cell.y, cell.h, hh, p.node.props['Layout.alignment.v'], 'AlignTop', 'AlignVCenter', 'AlignBottom', 'AlignVCenter');
      const r = snap({ x: fx.pos, y: fy.pos, w: fx.size, h: fy.size });
      const notes = [...hw.notes, ...hh.notes];
      this.out.set(p.node.uid, {
        ...r, hidden: false, notes, hintW: hw.hint, hintH: hh.hint, fillW: hw.fill, fillH: hh.fill, cell: snap(mc),
      });
      this.arrange(p.node, r.w, r.h);
    }
  }

  private stack(n: LNode, W: number, H: number) {
    const idx = num(n.props.currentIndex);
    const self = this.out.get(n.uid)!;
    self.cells = [{ x: 0, y: 0, w: W, h: H }];
    n.children.forEach((c, i) => {
      if (i !== idx) return this.hide(c, `not the currentIndex (${idx}): StackLayout hides it`);
      const hw = this.childHint(c, 'w'), hh = this.childHint(c, 'h');
      // StackLayout puts every child at 0,0 and ignores Layout.alignment.
      const w = hw.fill ? clamp(W, hw.hint.min, hw.hint.max) : hw.hint.pref;
      const h = hh.fill ? clamp(H, hh.hint.min, hh.hint.max) : hh.hint.pref;
      this.out.set(c.uid, { x: 0, y: 0, w: Math.round(w), h: Math.round(h), hidden: false, notes: [...hw.notes, ...hh.notes], hintW: hw.hint, hintH: hh.hint, fillW: hw.fill, fillH: hh.fill });
      this.arrange(c, Math.round(w), Math.round(h));
    });
    if (idx >= n.children.length) self.notes.push(`currentIndex ${idx} is past the last child: nothing is shown`);
  }

  // ---------------------------------------------------------------- positioners

  /**
   * Row, Column, Grid and Flow. W/H are the positioner's own size when something gave it one
   * (Flow wraps at it, RightToLeft mirrors in it). With write=false it only measures.
   */
  positioner(n: LNode, W: number | undefined, H: number | undefined, write: boolean) {
    const P = n.props;
    const pad = num(P.padding);
    const side = (k: string) => (set(P[k]) ? num(P[k]) : pad);
    const l = side('leftPadding'), r = side('rightPadding'), t = side('topPadding'), b = side('bottomPadding');
    const spacing = num(P.spacing);
    const rtl = n.kind !== 'Column' && P.layoutDirection === 'RightToLeft';
    const placed: { node: LNode; x: number; y: number; w: number; h: number }[] = [];
    const skipped: { node: LNode; why: string }[] = [];
    const items: { node: LNode; w: number; h: number }[] = [];
    for (const c of n.children) {
      const s = this.natural(c);
      if (!visible(c)) skipped.push({ node: c, why: 'visible: false, so it is skipped' });
      else if (s.w <= 0 || s.h <= 0) skipped.push({ node: c, why: 'zero width or height: positioners skip it, and its spacing' });
      else items.push({ node: c, ...s });
    }
    const gaps: Rect[] = [];
    let cw = 0, ch = 0;

    if (n.kind === 'Row' || n.kind === 'Column') {
      let at = n.kind === 'Row' ? l : t;
      items.forEach((it, i) => {
        if (n.kind === 'Row') {
          placed.push({ node: it.node, x: at, y: t, w: it.w, h: it.h });
          at += it.w;
          if (i < items.length - 1) { gaps.push({ x: at, y: t, w: spacing, h: 0 }); at += spacing; }
          ch = Math.max(ch, it.h);
        } else {
          placed.push({ node: it.node, x: l, y: at, w: it.w, h: it.h });
          at += it.h;
          if (i < items.length - 1) { gaps.push({ x: l, y: at, w: 0, h: spacing }); at += spacing; }
          cw = Math.max(cw, it.w);
        }
      });
      if (n.kind === 'Row') { cw = at - l; for (const gp of gaps) gp.h = ch; }
      else { ch = at - t; for (const gp of gaps) gp.w = cw; }
    } else if (n.kind === 'Grid') {
      let cols = num(P.columns, UNSET), rows = num(P.rows, UNSET);
      const count = items.length;
      if (cols <= 0 && rows <= 0) cols = 4;
      if (cols > 0 && rows <= 0) rows = Math.ceil(count / cols);
      else if (rows > 0 && cols <= 0) cols = Math.ceil(count / rows);
      const ttb = P.flow === 'TopToBottom';
      const rs = set(P.rowSpacing) ? num(P.rowSpacing) : spacing;
      const cs = set(P.columnSpacing) ? num(P.columnSpacing) : spacing;
      const at = items.map((_, i) => (ttb ? { r: i % rows, c: Math.floor(i / rows) } : { r: Math.floor(i / cols), c: i % cols }));
      const colW = Array(cols).fill(0), rowH = Array(rows).fill(0);
      items.forEach((it, i) => {
        if (at[i].c < cols && at[i].r < rows) { colW[at[i].c] = Math.max(colW[at[i].c], it.w); rowH[at[i].r] = Math.max(rowH[at[i].r], it.h); }
      });
      const colX: number[] = [], rowY: number[] = [];
      let x = l;
      for (let c = 0; c < cols; c++) { colX[c] = x; x += colW[c]; if (c < cols - 1) { gaps.push({ x, y: t, w: cs, h: 0 }); x += cs; } }
      let y = t;
      for (let rr = 0; rr < rows; rr++) { rowY[rr] = y; y += rowH[rr]; if (rr < rows - 1) { gaps.push({ x: l, y, w: 0, h: rs }); y += rs; } }
      cw = x - l; ch = y - t;
      for (const gp of gaps) { if (gp.h === 0) gp.h = ch; if (gp.w === 0) gp.w = cw; }
      const ha = P.horizontalItemAlignment, va = P.verticalItemAlignment;
      items.forEach((it, i) => {
        const { r: rr, c } = at[i];
        if (c >= cols || rr >= rows) { skipped.push({ node: it.node, why: 'no cell left for it' }); return; }
        const ox = ha === 'AlignHCenter' ? (colW[c] - it.w) / 2 : ha === 'AlignRight' ? colW[c] - it.w : 0;
        const oy = va === 'AlignVCenter' ? (rowH[rr] - it.h) / 2 : va === 'AlignBottom' ? rowH[rr] - it.h : 0;
        placed.push({ node: it.node, x: colX[c] + ox, y: rowY[rr] + oy, w: it.w, h: it.h });
      });
    } else {
      // Flow
      const ttb = P.flow === 'TopToBottom';
      const limit = ttb ? (H === undefined ? undefined : H - b) : W === undefined ? undefined : W - r;
      let x = l, y = t, line = 0, maxX = 0, maxY = 0;
      let first = true;
      for (const it of items) {
        if (!ttb) {
          if (!first && limit !== undefined && x + it.w > limit) { x = l; y += line + spacing; line = 0; }
          placed.push({ node: it.node, x, y, w: it.w, h: it.h });
          x += it.w; maxX = Math.max(maxX, x); line = Math.max(line, it.h); maxY = Math.max(maxY, y + it.h);
          x += spacing;
        } else {
          if (!first && limit !== undefined && y + it.h > limit) { y = t; x += line + spacing; line = 0; }
          placed.push({ node: it.node, x, y, w: it.w, h: it.h });
          y += it.h; maxY = Math.max(maxY, y); line = Math.max(line, it.w); maxX = Math.max(maxX, x + it.w);
          y += spacing;
        }
        first = false;
      }
      cw = Math.max(0, maxX - l); ch = Math.max(0, maxY - t);
    }

    const iw = cw + l + r, ih = ch + t + b;
    if (!write) return { w: iw, h: ih };
    const w = W ?? iw, h = H ?? ih;
    const self = this.out.get(n.uid)!;
    const mx = (x: number, ww: number) => (rtl ? w - x - ww : x);
    self.pad = { l, t, r, b };
    self.gaps = gaps.filter((g) => g.w > 0 && g.h > 0).map((g) => ({ ...g, x: mx(g.x, g.w) }));
    for (const s of skipped) this.hide(s.node, s.why);
    for (const it of placed) {
      const geo: Geo = { x: mx(it.x, it.w), y: it.y, w: it.w, h: it.h, hidden: false, notes: [] };
      this.out.set(it.node.uid, geo);
      this.arrange(it.node, it.w, it.h);
    }
    return { w, h };
  }

  // ---------------------------------------------------------------- anchors

  private anchors(n: LNode, W: number, H: number) {
    const self = this.out.get(n.uid)!;
    self.lines = [];
    const kids = n.children;
    const byId = new Map(kids.map((c) => [c.id, c]));
    const done = new Map<string, Rect>();
    const deps = (c: LNode) => {
      const d = new Set<string>();
      for (const [k, v] of Object.entries(c.props)) {
        if (!k.startsWith('anchors.') || typeof v !== 'string' || v === 'none') continue;
        const t = v.split('.')[0];
        if (t !== 'parent' && byId.has(t) && t !== c.id) d.add(t);
      }
      return d;
    };
    const order: LNode[] = [];
    const pending = new Set(kids);
    while (pending.size) {
      let progressed = false;
      for (const c of [...pending]) {
        if ([...deps(c)].every((d) => !pending.has(byId.get(d)!))) { order.push(c); pending.delete(c); progressed = true; }
      }
      if (!progressed) { for (const c of pending) order.push(c); break; }
    }
    const looped = new Set(order.slice(kids.length - pending.size).map((c) => c.uid));
    for (const c of order) {
      const P = c.props;
      const notes: string[] = [];
      const nat = this.natural(c);
      const target = (t: string): Rect | undefined => (t === 'parent' ? { x: 0, y: 0, w: W, h: H } : done.get(t));
      const line = (v: unknown): number | undefined => {
        if (typeof v !== 'string' || v === 'none') return undefined;
        const [t, which] = v.split('.');
        if (t === c.id) { notes.push(`anchored to itself (${v}): ignored`); return undefined; }
        const r = target(t);
        if (!r) { notes.push(`${v}: ${byId.has(t) ? 'that item is part of an anchor loop' : 'no such item'}`); return undefined; }
        switch (which) {
          // Centre lines land on whole pixels (anchors.alignWhenCentered).
          case 'left': return r.x; case 'right': return r.x + r.w; case 'horizontalCenter': return r.x + half(r.w);
          case 'top': return r.y; case 'bottom': return r.y + r.h; case 'verticalCenter': return r.y + half(r.h);
        }
        return undefined;
      };
      const fill = P['anchors.fill'] !== 'none' && P['anchors.fill'] !== undefined ? String(P['anchors.fill']) : undefined;
      const cin = P['anchors.centerIn'] !== 'none' && P['anchors.centerIn'] !== undefined ? String(P['anchors.centerIn']) : undefined;
      const pick = (k: string, viaFill?: string, viaCenter?: string) => {
        if (fill && viaFill) return line(`${fill}.${viaFill}`);
        if (cin && viaCenter) return line(`${cin}.${viaCenter}`);
        return line(P[k]);
      };
      const m = num(P['anchors.margins']);
      const mg = (k: string) => (set(P[k]) ? num(P[k]) : m);
      const L = pick('anchors.left', 'left'), R = pick('anchors.right', 'right'), HC = pick('anchors.horizontalCenter', undefined, 'horizontalCenter');
      const T = pick('anchors.top', 'top'), B = pick('anchors.bottom', 'bottom'), VC = pick('anchors.verticalCenter', undefined, 'verticalCenter');
      const lm = mg('anchors.leftMargin'), rm = mg('anchors.rightMargin'), tm = mg('anchors.topMargin'), bm = mg('anchors.bottomMargin');
      const ho = num(P['anchors.horizontalCenterOffset']), vo = num(P['anchors.verticalCenterOffset']);
      const solve = (a: number | undefined, z: number | undefined, mid: number | undefined, ma: number, mz: number, off: number, size: number, pos: number, dim: string) => {
        if (a !== undefined && z !== undefined) {
          if (set(P[dim])) notes.push(`${dim} is ignored: two opposite anchors decide it`);
          return { p: a + ma, s: z - mz - (a + ma) };
        }
        if (a !== undefined && mid !== undefined) return { p: a + ma, s: 2 * (mid + off - (a + ma)) };
        if (z !== undefined && mid !== undefined) { const s = 2 * (z - mz - (mid + off)); return { p: z - mz - s, s }; }
        if (a !== undefined) return { p: a + ma, s: size };
        if (z !== undefined) return { p: z - mz - size, s: size };
        if (mid !== undefined) return { p: mid + off - half(size), s: size };
        return { p: pos, s: size };
      };
      const hx = solve(L, R, HC, lm, rm, ho, nat.w, num(P.x), 'width');
      const vy = solve(T, B, VC, tm, bm, vo, nat.h, num(P.y), 'height');
      if (looped.has(c.uid)) notes.push('part of an anchor loop: Qt warns and the result is undefined');
      const rect = { x: hx.p, y: vy.p, w: hx.s, h: vy.s };
      done.set(c.id, rect);
      this.out.set(c.uid, { ...rect, hidden: !visible(c), notes });
      if (visible(c)) {
        // Guide lines: from the anchor line to the edge it holds.
        const cy = rect.y + rect.h / 2, cx = rect.x + rect.w / 2;
        const lines = self.lines!;
        if (L !== undefined) lines.push({ x1: L, y1: cy, x2: rect.x, y2: cy, label: lm ? String(lm) : undefined, kind: 'margin' });
        if (R !== undefined) lines.push({ x1: rect.x + rect.w, y1: cy, x2: R, y2: cy, label: rm ? String(rm) : undefined, kind: 'margin' });
        if (T !== undefined) lines.push({ x1: cx, y1: T, x2: cx, y2: rect.y, label: tm ? String(tm) : undefined, kind: 'margin' });
        if (B !== undefined) lines.push({ x1: cx, y1: rect.y + rect.h, x2: cx, y2: B, label: bm ? String(bm) : undefined, kind: 'margin' });
        if (HC !== undefined) lines.push({ x1: HC, y1: rect.y - 6, x2: HC, y2: rect.y + rect.h + 6, label: ho ? String(ho) : undefined, kind: 'center' });
        if (VC !== undefined) lines.push({ x1: rect.x - 6, y1: VC, x2: rect.x + rect.w + 6, y2: VC, label: vo ? String(vo) : undefined, kind: 'center' });
        this.arrange(c, rect.w, rect.h);
      } else this.arrange(c, rect.w, rect.h);
    }
  }
}

// ---------------------------------------------------------------- helpers

/** Half a size, as anchors see it: with alignWhenCentered an odd size rounds up, so centres land on whole pixels. */
function half(w: number) {
  return Math.trunc(w) % 2 ? (w + 1) / 2 : w / 2;
}

interface Cell { min: number; pref: number; max: number; stretch: number; explicit: boolean; ignored: boolean; single: boolean; uniform?: boolean }

function placeGrid(kids: LNode[], columns: number, rows: number, ttb: boolean) {
  const out: { node: LNode; row: number; col: number; rowSpan: number; colSpan: number }[] = [];
  const taken = new Set<string>();
  const free = (r: number, c: number, rs: number, cs: number) => {
    for (let i = r; i < r + rs; i++) for (let j = c; j < c + cs; j++) if (taken.has(i + ',' + j)) return false;
    return true;
  };
  let nr = 0, nc = 0;
  for (const k of kids) {
    const P = k.props;
    const rs = Math.max(1, num(P['Layout.rowSpan'], 1)), cs = Math.max(1, num(P['Layout.columnSpan'], 1));
    let row = num(P['Layout.row'], UNSET), col = num(P['Layout.column'], UNSET);
    const explicit = row >= 0 || col >= 0;
    if (explicit) {
      row = Math.max(0, row); col = Math.max(0, col);
      // A column (or row) outside the limit is treated as not set.
      if (!ttb && columns > 0 && col >= columns) { row = -1; col = -1; }
      if (ttb && rows > 0 && row >= rows) { row = -1; col = -1; }
    }
    if (row < 0 || col < 0) {
      // Find the next free cell from the cursor.
      for (let guard = 0; guard < 10000; guard++) {
        if (!ttb && columns > 0 && nc + cs > columns) { nc = 0; nr++; }
        if (ttb && rows > 0 && nr + rs > rows) { nr = 0; nc++; }
        if (free(nr, nc, rs, cs)) break;
        if (ttb) nr++; else nc++;
      }
      row = nr; col = nc;
    }
    for (let i = row; i < row + rs; i++) for (let j = col; j < col + cs; j++) taken.add(i + ',' + j);
    out.push({ node: k, row, col, rowSpan: rs, colSpan: cs });
    if (ttb) { nr = row + rs; nc = col; } else { nc = col + cs; nr = row; }
  }
  return out;
}

/**
 * Share `target` among cells, as QGridLayoutRowData::calculateGeometries does.
 * Below the preferred total the cells shrink toward their minimum along a power curve;
 * above it, extra space goes in proportion to each cell's size (or by stretch factor),
 * up to each cell's maximum. Past the total maximum, every cell grows again.
 */
export function distribute(boxes: { min: number; pref: number; max: number; stretch: number }[], target: number): number[] {
  const n = boxes.length;
  const sumMin = boxes.reduce((s, b) => s + b.min, 0);
  const sumPref = boxes.reduce((s, b) => s + b.pref, 0);
  const sumMax = boxes.reduce((s, b) => s + b.max, 0);
  if (target <= sumMin) return boxes.map((b) => b.min);
  if (target < sumPref) {
    const avail = target - sumMin, desiredSum = sumPref - sumMin;
    const f = boxes.map((b) => { const d = b.pref - b.min; return d * Math.pow(avail / desiredSum, d / desiredSum); });
    const sf = f.reduce((s, x) => s + x, 0);
    return boxes.map((b, i) => b.min + (sf ? (avail * f[i]) / sf : 0));
  }
  const larger = target > sumMax;
  const sizes = boxes.map((b) => (larger ? b.max : b.pref));
  let avail = target - (larger ? sumMax : sumPref);
  if (avail <= 0) return sizes;
  const sumSizes = sizes.reduce((s, x) => s + x, 0);
  // Every cell's stretch factor counts, even on a cell that can't grow.
  const sumStretches = boxes.reduce((s, b) => s + (b.stretch > 0 ? b.stretch : 0), 0);
  const factors = new Array(n).fill(0);
  const result: number[] = new Array(n).fill(-1);
  let sumFactors = 0;
  let capped = false;
  for (let i = 0; i < n; i++) {
    const box = boxes[i];
    const boxSize = larger ? box.max : box.pref;
    const desired = larger ? INF : box.max;
    if (boxSize >= desired) { result[i] = boxSize; factors[i] = 0; continue; }
    const stretch = box.stretch;
    if (sumStretches === 0) {
      factors[i] = stretch < 0 ? (sizes[i] === 0 ? 1 : sizes[i]) : 0;
      if (stretch === 0) factors[i] = 0;
    } else if (stretch === sumStretches) {
      factors[i] = 1;
    } else if (stretch <= 0) {
      factors[i] = 0;
    } else {
      let ultimateSize: number, ultimateSum: number;
      const x = (stretch * sumSizes - sumStretches * boxSize) / (sumStretches - stretch);
      if (x >= 0) { ultimateSize = boxSize + x; ultimateSum = sumSizes + x; }
      else { ultimateSize = boxSize; ultimateSum = (sumStretches * boxSize) / stretch; }
      ultimateSize = (ultimateSize * 3) / 2;
      ultimateSum = (ultimateSum * 3) / 2;
      const beta = ultimateSum - sumSizes;
      if (!beta) factors[i] = 1;
      else {
        const alpha = Math.min(avail, beta);
        const ultimateFactor = (stretch * ultimateSum) / sumStretches - boxSize;
        const transitional = (avail * (ultimateSize - boxSize)) / beta;
        factors[i] = (alpha * ultimateFactor + (beta - alpha) * transitional) / beta;
      }
    }
    sumFactors += factors[i];
    if (desired < avail) capped = true;
  }
  let again = capped;
  while (again) {
    again = false;
    for (let i = 0; i < n; i++) {
      if (result[i] >= 0) continue;
      const maxSize = larger ? INF : boxes[i].max;
      const add = sumFactors ? (avail * factors[i]) / sumFactors : 0;
      if (sizes[i] + add >= maxSize) {
        result[i] = maxSize;
        avail -= maxSize - sizes[i];
        sumFactors -= factors[i];
        again = avail > 0;
        if (!again) break;
      }
    }
  }
  for (let i = 0; i < n; i++) if (result[i] < 0) result[i] = sizes[i] + (sumFactors ? (avail * factors[i]) / sumFactors : 0);
  // Space nobody could take (say, the stretch factors are all on items that can't grow)
  // ends up in the last cell.
  const used = result.reduce((s, x) => s + x, 0);
  if (n && used < target - 1e-9) result[n - 1] += target - used;
  return result;
}

/** Cell positions along one axis: x is the start, w the size. Ignored cells get no size and no spacing. */
function place(cells: Cell[], target: number, spacing: number): { x: number; w: number }[] {
  const used = cells.map((c, i) => (c.ignored ? -1 : i)).filter((i) => i >= 0);
  const gaps = Math.max(0, used.length - 1) * spacing;
  const uniform = used.length > 0 && cells[used[0]].uniform;
  const sizes = uniform
    ? used.map((i) => Math.max(cells[i].min, (target - gaps) / used.length))
    : distribute(used.map((i) => cells[i]), target - gaps);
  const out = cells.map(() => ({ x: 0, w: 0 }));
  let at = 0;
  used.forEach((ci, k) => {
    out[ci] = { x: at, w: sizes[k] };
    at += sizes[k] + spacing;
  });
  // Ignored cells sit where the next used cell starts, so spans across them still work.
  let next = at - spacing;
  for (let i = cells.length - 1; i >= 0; i--) {
    if (cells[i].ignored) out[i] = { x: next, w: 0 };
    else next = out[i].x;
  }
  return out;
}

/** Qt Quick Layouts snap to whole pixels. */
function snap(r: Rect): Rect {
  const x = Math.round(r.x), y = Math.round(r.y);
  return { x, y, w: Math.round(r.x + r.w) - x, h: Math.round(r.y + r.h) - y };
}

/** Lay out a whole tree. The root gets its explicit width/height, or else its implicit size. */
export function layoutTree(root: LNode, measure: Measure, style: StyleName = 'Basic'): GeoMap {
  const e = new Engine(measure, style);
  const size = e.natural(root);
  e.out.set(root.uid, { x: 0, y: 0, w: size.w, h: size.h, hidden: false, notes: [] });
  e.arrange(root, size.w, size.h);
  return e.out;
}

/** The root's implicit size, for the readout. */
export function implicitOf(root: LNode, measure: Measure, style: StyleName = 'Basic') {
  return new Engine(measure, style).implicit(root);
}
