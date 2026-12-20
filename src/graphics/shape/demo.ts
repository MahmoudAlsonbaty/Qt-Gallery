import type { Values } from '../../lib/types';
import type { Preset } from '../types';
import { num, int, str, indent, lines, imports } from '../qmlgen.ts';
import { shapePathQml, type SPath } from './model.ts';

export interface Handle {
  x: number;
  y: number;
  kind: 'end' | 'ctrl';
  label: string;
  set: (v: Values, x: number, y: number) => void;
}

export interface Built {
  paths: SPath[];
  handles: Handle[];
  /** Control-polygon lines drawn as guides. */
  arms: [number, number, number, number][];
}

const BG = '#16191e';
const CX = 320, CY = 200;

export const presets: Preset[] = [
  {
    id: 'curve',
    name: 'Curve editor',
    blurb: 'One ShapePath with one segment. Drag the round end points and the square control points to see how PathLine, PathQuad, PathCubic and PathArc bend.',
    tries: [
      'Drag a <b>square</b> control point: the curve leans toward it but does not touch it.',
      'Switch <code>segment</code> to Arc, then flip <code>useLargeArc</code> and <code>direction</code>: same two end points, four different arcs.',
      'Set <code>capStyle</code> to FlatCap: the stroke stops exactly at the end points.',
    ],
    values: {
      segment: 'Cubic', sx: 90, sy: 300, c1x: 190, c1y: 60, c2x: 450, c2y: 350, ex: 550, ey: 110,
      strokeColor: '#41cd52', strokeWidth: 8, capStyle: 'RoundCap', fillEnabled: false,
    },
  },
  {
    id: 'ring',
    name: 'Progress ring',
    blurb: 'A circular progress indicator, like a fitness app or a download badge. A grey track plus a PathAngleArc whose sweepAngle is bound to a value.',
    tries: [
      'Move <code>value</code>: the arc animates because of the <code>Behavior on sweepAngle</code>.',
      'Compare <code>capStyle</code> RoundCap and FlatCap at 0% and 100%.',
      'Make <code>strokeWidth</code> large: a stroke is centred on the path, so it grows inward and outward.',
    ],
    values: { value: 68, strokeColor: '#41cd52', strokeWidth: 20, capStyle: 'RoundCap', fillEnabled: false },
  },
  {
    id: 'chart',
    name: 'Line chart',
    blurb: 'A lightweight chart without the Charts module: a PathPolyline built from data, plus a second path filled with a fading LinearGradient.',
    tries: [
      'Drag any data point up or down; the <code>samples</code> array in the code updates.',
      'Try <code>joinStyle</code> MiterJoin, BevelJoin and RoundJoin with a thick stroke and look at the peaks.',
      'Turn on <code>strokeStyle</code> DashLine for a "forecast" look.',
    ],
    values: {
      samples: [0.32, 0.5, 0.41, 0.7, 0.56, 0.82, 0.64, 0.92],
      strokeColor: '#5aa8ff', strokeWidth: 4, joinStyle: 'RoundJoin', capStyle: 'RoundCap', fillEnabled: false,
    },
  },
  {
    id: 'bubble',
    name: 'Speech bubble',
    blurb: 'Chat bubbles, tooltips and onboarding callouts: a rounded rectangle with a tail, made of PathLine and PathArc segments in one closed outline.',
    tries: [
      'Drag the tail tip to point it somewhere else.',
      'Change <code>cornerRadius</code>; each corner is one PathArc.',
      'Set <code>strokeWidth</code> to 0 to drop the outline.',
    ],
    values: {
      cornerRadius: 26, tailX: 250, tailY: 320, fillColor: '#2b6fd6', strokeColor: '#9cc3ff', strokeWidth: 3,
      joinStyle: 'RoundJoin', fillEnabled: true,
    },
  },
  {
    id: 'star',
    name: 'Star badge',
    blurb: 'Rating stars, achievement badges and "new" stickers. The points come from a JavaScript binding, so changing points or innerRatio rebuilds the outline.',
    tries: [
      'Drag the inner handle toward the centre to make the star sharper.',
      'Turn on <code>polygram</code>, then switch <code>fillRule</code>: OddEvenFill leaves a hole where the lines cross, WindingFill fills it.',
      'With <code>joinStyle</code> MiterJoin, raise <code>miterLimit</code> to stop the tips being cut off.',
    ],
    values: {
      points: 5, innerRatio: 0.45, polygram: false, radius: 150,
      fillColor: '#f5b544', strokeColor: '#ffe2a8', strokeWidth: 8, joinStyle: 'MiterJoin', miterLimit: 4, fillEnabled: true,
    },
  },
  {
    id: 'icon',
    name: 'SVG icon',
    blurb: 'Paste path data from a design tool into PathSvg to get a crisp, recolourable vector icon that scales with no blur.',
    tries: [
      'Pick the Pin icon and switch <code>fillRule</code>: both outlines run clockwise, so WindingFill fills the hole.',
      'Change <code>fillColor</code>: icons made this way follow your theme colours.',
      'Set <code>preferredRendererType</code> to CurveRenderer, the GPU curve renderer from Qt 6.6, for smooth edges without multisampling.',
    ],
    values: { icon: 'Pin', fillColor: '#ff7ab6', strokeColor: '#ffd0e6', strokeWidth: 3, joinStyle: 'RoundJoin', fillEnabled: true },
  },
];

const ICONS: Record<string, string> = {
  Heart: 'M 320 330 C 210 262 150 205 150 148 C 150 98 190 66 236 66 C 276 66 305 92 320 122 C 335 92 364 66 404 66 C 450 66 490 98 490 148 C 490 205 430 262 320 330 Z',
  Bolt: 'M 352 46 L 196 232 L 300 232 L 268 354 L 444 158 L 338 158 Z',
  Pin: 'M 320 360 C 300 336 200 236 200 166 A 120 120 0 0 1 440 166 C 440 236 340 336 320 360 Z M 270 166 A 50 50 0 1 1 370 166 A 50 50 0 1 1 270 166 Z',
};

// ---------- geometry ----------

function chartPoints(samples: number[]) {
  const n = samples.length;
  return samples.map((s, i) => ({ x: 70 + (i * 500) / (n - 1), y: 340 - s * 260 }));
}

function starPoints(v: Values) {
  const n = Math.max(3, Math.round(Number(v.points)));
  const R = Number(v.radius);
  const pts: { x: number; y: number }[] = [];
  if (v.polygram) {
    // {n/2} star polygon: one line that skips every other vertex and crosses itself.
    for (let i = 0; i <= n; i++) {
      const a = ((i * 2 * 2 * Math.PI) / n) - Math.PI / 2;
      pts.push({ x: CX + R * Math.cos(a), y: CY + 10 + R * Math.sin(a) });
    }
  } else {
    for (let i = 0; i <= n * 2; i++) {
      const r = i % 2 ? R * Number(v.innerRatio) : R;
      const a = (i * Math.PI) / n - Math.PI / 2;
      pts.push({ x: CX + r * Math.cos(a), y: CY + 10 + r * Math.sin(a) });
    }
  }
  return pts;
}

const BUB = { x0: 150, y0: 80, x1: 490, y1: 250, half: 20 };

export function build(v: Values, preset: string): Built {
  const set = (k: string) => (vv: Values, x: number) => (vv[k] = Math.round(x));
  void set;
  switch (preset) {
    case 'curve': {
      const seg = String(v.segment);
      const p = { sx: +v.sx!, sy: +v.sy!, c1x: +v.c1x!, c1y: +v.c1y!, c2x: +v.c2x!, c2y: +v.c2y!, ex: +v.ex!, ey: +v.ey! } as Record<string, number>;
      const els: SPath['els'] =
        seg === 'Line' ? [{ t: 'line', x: p.ex, y: p.ey }]
        : seg === 'Quad' ? [{ t: 'quad', cx: p.c1x, cy: p.c1y, x: p.ex, y: p.ey }]
        : seg === 'Arc' ? [{ t: 'arc', x: p.ex, y: p.ey, rx: +v.radiusX!, ry: +v.radiusY!, large: !!v.useLargeArc, cw: v.direction !== 'Counterclockwise' }]
        : [{ t: 'cubic', c1x: p.c1x, c1y: p.c1y, c2x: p.c2x, c2y: p.c2y, x: p.ex, y: p.ey }];
      const pt = (kx: string, ky: string, kind: 'end' | 'ctrl', label: string): Handle => ({
        x: p[kx], y: p[ky], kind, label, set: (vv, x, y) => { vv[kx] = Math.round(x); vv[ky] = Math.round(y); },
      });
      const handles = [pt('sx', 'sy', 'end', 'startX, startY'), pt('ex', 'ey', 'end', 'x, y')];
      const arms: Built['arms'] = [];
      if (seg === 'Quad') {
        handles.push(pt('c1x', 'c1y', 'ctrl', 'controlX, controlY'));
        arms.push([p.sx, p.sy, p.c1x, p.c1y], [p.c1x, p.c1y, p.ex, p.ey]);
      } else if (seg === 'Cubic') {
        handles.push(pt('c1x', 'c1y', 'ctrl', 'control1X, control1Y'), pt('c2x', 'c2y', 'ctrl', 'control2X, control2Y'));
        arms.push([p.sx, p.sy, p.c1x, p.c1y], [p.ex, p.ey, p.c2x, p.c2y]);
      }
      return { paths: [{ startX: p.sx, startY: p.sy, els, styled: true }], handles, arms };
    }
    case 'ring': {
      const R = 120;
      const arc = (sweep: number) => ({ t: 'angleArc' as const, cx: CX, cy: CY, rx: R, ry: R, start: -90, sweep });
      return {
        paths: [
          { comment: 'track', els: [{ t: 'angleArc', cx: CX, cy: CY, rx: R, ry: R, start: 0, sweep: 360 }], stroke: '#2a3038', fill: 'transparent', cap: 'FlatCap', styled: false },
          { comment: 'progress', els: [arc(3.6 * Number(v.value))], fill: 'transparent', styled: true },
        ],
        handles: [],
        arms: [],
      };
    }
    case 'chart': {
      const samples = (v.samples as number[]) ?? [];
      const pts = chartPoints(samples);
      // PathPolyline starts with a move to its first point, so the area is the polyline
      // followed by two lines along the bottom (the fill closes back to the first point).
      const area: SPath = {
        comment: 'area under the line',
        els: [{ t: 'polyline', pts }, { t: 'line', x: pts[pts.length - 1].x, y: 340 }, { t: 'line', x: pts[0].x, y: 340 }],
        stroke: 'transparent', strokeWidth: 0, cap: 'SquareCap', join: 'BevelJoin', styled: false,
        grad: { x1: 0, y1: 80, x2: 0, y2: 340, stops: [{ position: 0, color: '#665aa8ff' }, { position: 1, color: '#005aa8ff' }] },
      };
      const line: SPath = { comment: 'the line', els: [{ t: 'polyline', pts }], fill: 'transparent', styled: true };
      return {
        paths: [area, line],
        handles: pts.map((q, i) => ({
          x: q.x, y: q.y, kind: 'end', label: `samples[${i}]`,
          set: (vv, _x, y) => {
            const s = [...(vv.samples as number[])];
            s[i] = Math.round(Math.min(1, Math.max(0, (340 - y) / 260)) * 100) / 100;
            vv.samples = s;
          },
        })),
        arms: [],
      };
    }
    case 'bubble': {
      const { x0, y0, x1, y1, half } = BUB;
      const r = Math.min(Number(v.cornerRadius), (y1 - y0) / 2);
      const tx = Math.min(x1 - r - half, Math.max(x0 + r + half, Number(v.tailX)));
      const tipX = Number(v.tailX), tipY = Number(v.tailY);
      const arc = (x: number, y: number) => ({ t: 'arc' as const, x, y, rx: r, ry: r, large: false, cw: true });
      const els: SPath['els'] = [
        { t: 'line', x: x1 - r, y: y0 }, arc(x1, y0 + r),
        { t: 'line', x: x1, y: y1 - r }, arc(x1 - r, y1),
        { t: 'line', x: tx + half, y: y1 }, { t: 'line', x: tipX, y: tipY }, { t: 'line', x: tx - half, y: y1 },
        { t: 'line', x: x0 + r, y: y1 }, arc(x0, y1 - r),
        { t: 'line', x: x0, y: y0 + r }, arc(x0 + r, y0),
      ];
      return {
        paths: [{ startX: x0 + r, startY: y0, els, styled: true }],
        handles: [{ x: tipX, y: tipY, kind: 'end', label: 'tail tip', set: (vv, x, y) => { vv.tailX = Math.round(Math.min(560, Math.max(80, x))); vv.tailY = Math.round(Math.min(390, Math.max(y1 + 6, y))); } }],
        arms: [],
      };
    }
    case 'star': {
      const pts = starPoints(v);
      const R = Number(v.radius);
      const n = Math.max(3, Math.round(Number(v.points)));
      const handles: Handle[] = [
        { x: pts[0].x, y: pts[0].y, kind: 'end', label: 'radius', set: (vv, _x, y) => (vv.radius = Math.round(Math.min(185, Math.max(40, CY + 10 - y)))) },
      ];
      if (!v.polygram) {
        handles.push({
          x: pts[1].x, y: pts[1].y, kind: 'ctrl', label: 'innerRatio',
          set: (vv, x, y) => {
            const d = Math.hypot(x - CX, y - CY - 10);
            vv.innerRatio = Math.round(Math.min(0.95, Math.max(0.1, d / R)) * 100) / 100;
          },
        });
      }
      void n;
      return { paths: [{ els: [{ t: 'polyline', pts }], styled: true }], handles, arms: [] };
    }
    case 'icon':
    default:
      return { paths: [{ els: [{ t: 'svg', d: ICONS[String(v.icon)] ?? ICONS.Pin }], styled: true }], handles: [], arms: [] };
  }
}

// ---------- QML ----------

function shapeHeader(v: Values, extra: string[] = []) {
  return [
    'anchors.fill: parent',
    ...(v.preferredRendererType !== 'UnknownRenderer' ? [`preferredRendererType: Shape.${v.preferredRendererType}`] : []),
    ...extra,
  ];
}

function root(body: string) {
  return `${imports('QtQuick', 'QtQuick.Shapes')}

Rectangle {
    width: 640
    height: 400
    color: "${BG}"

${indent(body)}
}
`;
}

export function code(v: Values, preset: string): string {
  const b = build(v, preset);
  switch (preset) {
    case 'ring': {
      const track = shapePathQml(v, b.paths[0]);
      const prog = shapePathQml(v, { ...b.paths[1], els: [{ t: 'raw', qml: `PathAngleArc {
    centerX: ${CX}; centerY: ${CY}
    radiusX: 120; radiusY: 120
    startAngle: -90
    sweepAngle: 360 * ring.value
    Behavior on sweepAngle { NumberAnimation { duration: 400; easing.type: Easing.OutCubic } }
}` }] });
      return root(lines(
        'Shape {',
        '    id: ring',
        indent(shapeHeader(v, [`property real value: ${num(Number(v.value) / 100)}   // 0 … 1`]).join('\n')),
        '',
        indent(track),
        indent(prog),
        '}',
        '',
        'Text {',
        '    anchors.centerIn: parent',
        '    text: Math.round(ring.value * 100) + "%"',
        '    color: "white"',
        '    font.pixelSize: 46',
        '    font.bold: true',
        '}',
      ));
    }
    case 'chart': {
      const samples = (v.samples as number[]).map((s) => num(s)).join(', ');
      const n = (v.samples as number[]).length;
      const poly = `PathPolyline {
    path: chart.samples.map((s, i) => Qt.point(70 + i * 500 / ${n - 1}, 340 - s * 260))
}`;
      const area = shapePathQml(v, { ...b.paths[0], els: [{ t: 'raw', qml: poly }, { t: 'line', x: 570, y: 340 }, { t: 'line', x: 70, y: 340 }] });
      const line = shapePathQml(v, { ...b.paths[1], els: [{ t: 'raw', qml: poly }] });
      return root(lines(
        'Shape {',
        '    id: chart',
        indent(shapeHeader(v, [`property var samples: [${samples}]`]).join('\n')),
        '',
        indent(area),
        indent(line),
        '}',
      ));
    }
    case 'star': {
      const pg = !!v.polygram;
      const poly = pg
        ? `PathPolyline {
    // {n/2} star polygon: visits every second vertex, so the outline crosses itself
    path: {
        const pts = []
        for (let i = 0; i <= star.points; ++i) {
            const a = i * 4 * Math.PI / star.points - Math.PI / 2
            pts.push(Qt.point(${CX} + star.radius * Math.cos(a), ${CY + 10} + star.radius * Math.sin(a)))
        }
        return pts
    }
}`
        : `PathPolyline {
    path: {
        const pts = []
        for (let i = 0; i <= star.points * 2; ++i) {
            const r = i % 2 ? star.radius * star.innerRatio : star.radius
            const a = i * Math.PI / star.points - Math.PI / 2
            pts.push(Qt.point(${CX} + r * Math.cos(a), ${CY + 10} + r * Math.sin(a)))
        }
        return pts
    }
}`;
      const sp = shapePathQml(v, { ...b.paths[0], els: [{ t: 'raw', qml: poly }] });
      return root(lines(
        'Shape {',
        '    id: star',
        indent(shapeHeader(v, [
          `property int points: ${int(v.points)}`,
          ...(pg ? [] : [`property real innerRatio: ${num(v.innerRatio)}`]),
          `property real radius: ${int(v.radius)}`,
        ]).join('\n')),
        '',
        indent(sp),
        '}',
      ));
    }
    case 'bubble':
      return root(lines(
        'Shape {',
        indent(shapeHeader(v).join('\n')),
        '',
        indent(shapePathQml(v, b.paths[0])),
        '}',
        '',
        'Text {',
        `    x: ${BUB.x0 + 30}; y: ${BUB.y0 + 24}`,
        `    width: ${BUB.x1 - BUB.x0 - 60}`,
        '    wrapMode: Text.WordWrap',
        '    text: "Shapes can be any outline: chat bubbles, tooltips, callouts."',
        '    color: "white"',
        '    font.pixelSize: 24',
        '}',
      ));
    default:
      return root(lines('Shape {', indent(shapeHeader(v).join('\n')), '', indent(b.paths.map((p) => shapePathQml(v, p)).join('\n')), '}'));
  }
}

const PER: Record<string, string[]> = {
  curve: ['segment', 'radiusX', 'radiusY', 'useLargeArc', 'direction'],
  ring: ['value'],
  chart: [],
  bubble: ['cornerRadius'],
  star: ['points', 'innerRatio', 'polygram'],
  icon: ['icon'],
};
const EXAMPLE_PROPS = new Set(Object.values(PER).flat());
const FILL = new Set(['fillColor', 'fillEnabled', 'fillRule']);

export function showProp(name: string, v: Values, preset: string): boolean {
  if (EXAMPLE_PROPS.has(name)) {
    if (!PER[preset]?.includes(name)) return false;
    if (['radiusX', 'radiusY', 'useLargeArc', 'direction'].includes(name)) return v.segment === 'Arc';
    if (name === 'innerRatio') return !v.polygram;
    return true;
  }
  if (FILL.has(name)) return ['bubble', 'star', 'icon', 'curve'].includes(preset) && (name === 'fillEnabled' || v.fillEnabled !== false);
  if (name === 'miterLimit') return v.joinStyle === 'MiterJoin';
  if (name === 'dashPattern' || name === 'dashOffset') return v.strokeStyle === 'DashLine';
  if (name === 'joinStyle') return preset !== 'ring';
  return true;
}

export { str };
