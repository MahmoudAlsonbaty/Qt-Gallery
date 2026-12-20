// Shape model shared by the web preview (SVG) and the QML generator, so both always
// describe the same path.
import type { Values } from '../../lib/types';
import { num, int, str, indent, lines } from '../qmlgen.ts';

export type El =
  | { t: 'line'; x: number; y: number }
  | { t: 'quad'; cx: number; cy: number; x: number; y: number }
  | { t: 'cubic'; c1x: number; c1y: number; c2x: number; c2y: number; x: number; y: number }
  | { t: 'arc'; x: number; y: number; rx: number; ry: number; large: boolean; cw: boolean }
  | { t: 'angleArc'; cx: number; cy: number; rx: number; ry: number; start: number; sweep: number }
  | { t: 'polyline'; pts: { x: number; y: number }[]; qml?: string }
  | { t: 'svg'; d: string }
  /** QML only: written as is, not drawn by the preview. */
  | { t: 'raw'; qml: string };

export interface Grad {
  x1: number; y1: number; x2: number; y2: number;
  stops: { position: number; color: string }[];
}

export interface SPath {
  comment?: string;
  startX?: number;
  startY?: number;
  els: El[];
  /** Style overrides for this path (otherwise the page's values). */
  stroke?: string;
  strokeWidth?: number;
  fill?: string; // 'transparent' allowed
  cap?: string;
  join?: string;
  grad?: Grad;
  /** Use the page's stroke/fill props for this path. */
  styled?: boolean;
}

const rad = (d: number) => (d * Math.PI) / 180;

/** SVG path data for one ShapePath. */
export function svgD(p: SPath): string {
  const out: string[] = [];
  let cx = p.startX ?? 0;
  let cy = p.startY ?? 0;
  let started = p.startX !== undefined;
  if (started) out.push(`M ${cx} ${cy}`);
  for (const e of p.els) {
    switch (e.t) {
      case 'line': out.push(`L ${e.x} ${e.y}`); cx = e.x; cy = e.y; break;
      case 'quad': out.push(`Q ${e.cx} ${e.cy} ${e.x} ${e.y}`); cx = e.x; cy = e.y; break;
      case 'cubic': out.push(`C ${e.c1x} ${e.c1y} ${e.c2x} ${e.c2y} ${e.x} ${e.y}`); cx = e.x; cy = e.y; break;
      case 'arc': out.push(`A ${e.rx} ${e.ry} 0 ${e.large ? 1 : 0} ${e.cw ? 1 : 0} ${e.x} ${e.y}`); cx = e.x; cy = e.y; break;
      case 'angleArc': {
        // PathAngleArc: degrees, 0 = 3 o'clock, positive sweep = clockwise (y points down).
        const sweep = Math.max(-360, Math.min(360, e.sweep));
        const a0 = rad(e.start);
        const sx = e.cx + e.rx * Math.cos(a0), sy = e.cy + e.ry * Math.sin(a0);
        out.push(`M ${sx} ${sy}`);
        if (Math.abs(sweep) < 1e-3) break;
        // Split into two halves so a full 360° circle still draws.
        const steps = Math.abs(sweep) > 180 ? 2 : 1;
        for (let i = 1; i <= steps; i++) {
          const a = rad(e.start + (sweep * i) / steps);
          const x = e.cx + e.rx * Math.cos(a), y = e.cy + e.ry * Math.sin(a);
          out.push(`A ${e.rx} ${e.ry} 0 0 ${sweep > 0 ? 1 : 0} ${x} ${y}`);
          cx = x; cy = y;
        }
        break;
      }
      case 'polyline':
        e.pts.forEach((pt, i) => out.push(`${i === 0 && !started ? 'M' : i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`));
        if (e.pts.length) { cx = e.pts[e.pts.length - 1].x; cy = e.pts[e.pts.length - 1].y; }
        break;
      case 'svg': out.push(e.d); break;
      case 'raw': break;
    }
    started = true;
  }
  void cx; void cy;
  return out.join(' ');
}

// ---------- QML ----------

export const QT = {
  strokeColor: '#ffffff', strokeWidth: 1, fillColor: '#ffffff', capStyle: 'SquareCap', joinStyle: 'BevelJoin',
  strokeStyle: 'SolidLine', dashPattern: '4, 2', dashOffset: 0, miterLimit: 2, fillRule: 'OddEvenFill',
};

/** The style lines of a ShapePath that differ from Qt's defaults. */
export function styleLines(v: Values, p: SPath): string[] {
  const out: string[] = [];
  const stroke = p.stroke ?? String(v.strokeColor);
  const width = p.strokeWidth ?? Number(v.strokeWidth);
  const fill = p.fill ?? (v.fillEnabled === false ? 'transparent' : String(v.fillColor));
  const cap = p.cap ?? String(v.capStyle);
  const join = p.join ?? String(v.joinStyle);
  out.push(`strokeColor: ${str(stroke)}`);
  out.push(`strokeWidth: ${num(width)}`);
  if (!p.grad) out.push(`fillColor: ${str(fill)}`);
  if (p.styled !== false && v.fillRule !== QT.fillRule && p.fill !== 'transparent') out.push(`fillRule: ShapePath.${v.fillRule}`);
  if (join !== QT.joinStyle) out.push(`joinStyle: ShapePath.${join}`);
  if (join === 'MiterJoin' && Number(v.miterLimit) !== QT.miterLimit) out.push(`miterLimit: ${num(v.miterLimit)}`);
  if (cap !== QT.capStyle) out.push(`capStyle: ShapePath.${cap}`);
  if (p.styled !== false && v.strokeStyle === 'DashLine') {
    out.push('strokeStyle: ShapePath.DashLine');
    if (String(v.dashPattern).replace(/\s/g, '') !== QT.dashPattern.replace(/\s/g, '')) out.push(`dashPattern: [${dashes(v).join(', ')}]`);
    if (Number(v.dashOffset) !== 0) out.push(`dashOffset: ${num(v.dashOffset)}`);
  }
  return out;
}

export function dashes(v: Values): number[] {
  const d = String(v.dashPattern).split(/[\s,]+/).map(Number).filter((n) => Number.isFinite(n) && n >= 0);
  return d.length ? d : [4, 2];
}

function elQml(e: El): string {
  switch (e.t) {
    case 'line': return `PathLine { x: ${num(e.x)}; y: ${num(e.y)} }`;
    case 'quad': return `PathQuad {\n    controlX: ${num(e.cx)}; controlY: ${num(e.cy)}\n    x: ${num(e.x)}; y: ${num(e.y)}\n}`;
    case 'cubic':
      return `PathCubic {\n    control1X: ${num(e.c1x)}; control1Y: ${num(e.c1y)}\n    control2X: ${num(e.c2x)}; control2Y: ${num(e.c2y)}\n    x: ${num(e.x)}; y: ${num(e.y)}\n}`;
    case 'arc':
      return lines(
        'PathArc {',
        `    x: ${num(e.x)}; y: ${num(e.y)}`,
        `    radiusX: ${num(e.rx)}; radiusY: ${num(e.ry)}`,
        e.large ? '    useLargeArc: true' : null,
        e.cw ? null : '    direction: PathArc.Counterclockwise',
        '}',
      );
    case 'angleArc':
      return `PathAngleArc {\n    centerX: ${num(e.cx)}; centerY: ${num(e.cy)}\n    radiusX: ${num(e.rx)}; radiusY: ${num(e.ry)}\n    startAngle: ${num(e.start)}\n    sweepAngle: ${num(e.sweep)}\n}`;
    case 'polyline':
      return e.qml ?? `PathPolyline {\n    path: [ ${e.pts.map((p) => `Qt.point(${num(p.x, 0)}, ${num(p.y, 0)})`).join(', ')} ]\n}`;
    case 'svg': return `PathSvg { path: ${str(e.d)} }`;
    case 'raw': return e.qml;
  }
}

export function shapePathQml(v: Values, p: SPath, extra: string[] = []): string {
  const body = [
    ...styleLines(v, p),
    ...(p.startX !== undefined ? [`startX: ${num(p.startX)}; startY: ${num(p.startY)}`] : []),
    ...(p.grad ? [gradQml(p.grad)] : []),
    ...extra,
    '',
    ...p.els.map(elQml),
  ];
  return lines(p.comment ? `ShapePath {  // ${p.comment}` : 'ShapePath {', indent(body.join('\n')), '}');
}

function gradQml(g: Grad): string {
  return lines(
    'fillGradient: LinearGradient {',
    `    x1: ${num(g.x1)}; y1: ${num(g.y1)}`,
    `    x2: ${num(g.x2)}; y2: ${num(g.y2)}`,
    ...g.stops.map((s) => `    GradientStop { position: ${num(s.position)}; color: ${str(s.color)} }`),
    '}',
  );
}

export const int_ = int;
