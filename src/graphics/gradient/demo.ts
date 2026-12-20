import type { Values } from '../../lib/types';
import type { Preset } from '../types';
import { num, str, indent, lines, imports } from '../qmlgen.ts';

export interface Stop { position: number; color: string }
export type Kind = 'Rectangle' | 'Linear' | 'Radial' | 'Conical';

/** Where each example's gradient lives on the stage. */
export interface Area { x: number; y: number; w: number; h: number; r: number }

export const AREAS: Record<string, Area> = {
  button: { x: 170, y: 150, w: 300, h: 92, r: 18 },
  scrim: { x: 0, y: 150, w: 640, h: 250, r: 0 },
  sky: { x: 0, y: 0, w: 640, h: 400, r: 0 },
  stripes: { x: 70, y: 170, w: 500, h: 60, r: 30 },
  spotlight: { x: 0, y: 0, w: 640, h: 400, r: 0 },
  spinner: { x: 220, y: 100, w: 200, h: 200, r: 100 },
};

// Geometry for every gradient type, so switching `kind` on any example still works.
const GEO = { x1: 120, y1: 100, x2: 520, y2: 300, centerX: 320, centerY: 200, focalX: 320, focalY: 200 };

export const presets: Preset[] = [
  {
    id: 'button',
    name: 'Button sheen',
    blurb: 'Call-to-action buttons and cards: a Rectangle gradient from a light to a darker shade gives depth with no image assets.',
    tries: [
      'Drag a stop marker in the bar under the stage, or click the bar to add a stop.',
      'Switch <code>orientation</code> to Horizontal.',
      'Change <code>radius</code>: the gradient is clipped to the rounded corners for free.',
    ],
    values: { ...GEO, kind: 'Rectangle', orientation: 'Vertical', radius: 18, stops: [{ position: 0, color: '#6ee787' }, { position: 0.5, color: '#41cd52' }, { position: 1, color: '#238a33' }] },
  },
  {
    id: 'scrim',
    name: 'Text scrim',
    blurb: 'Media apps and hero banners: a gradient from transparent to dark behind a caption keeps white text readable on any photo.',
    tries: [
      'Drag the top stop down and see where the darkening starts.',
      'Pick a stop and lower its alpha: <code>#00000000</code> is fully transparent black.',
    ],
    values: { ...GEO, kind: 'Rectangle', orientation: 'Vertical', radius: 0, stops: [{ position: 0, color: '#00000000' }, { position: 0.55, color: '#99000000' }, { position: 1, color: '#e6000000' }] },
  },
  {
    id: 'sky',
    name: 'Sky backdrop',
    blurb: 'Weather apps and splash screens: four or five stops make a sunset. Positions don\'t have to be evenly spaced.',
    tries: [
      'Move the stops close together for a sharp horizon, far apart for a soft one.',
      'Put two stops at the same position for a hard edge.',
    ],
    values: { ...GEO, kind: 'Rectangle', orientation: 'Vertical', radius: 0, stops: [{ position: 0, color: '#1b2a5c' }, { position: 0.45, color: '#7b4bd6' }, { position: 0.72, color: '#ff7a8a' }, { position: 0.86, color: '#ffb36b' }, { position: 1, color: '#ffe6a3' }] },
  },
  {
    id: 'stripes',
    name: 'Striped progress',
    blurb: 'Busy progress bars and caution tape: a short LinearGradient with hard stops, repeated across the shape with RepeatSpread.',
    tries: [
      'Drag the two round handles: the gradient line sets the stripe width and angle.',
      'Switch <code>spread</code>: PadSpread stretches the end colours, ReflectSpread mirrors each repeat.',
    ],
    values: { ...GEO, kind: 'Linear', spread: 'RepeatSpread', x1: 70, y1: 170, x2: 100, y2: 200, stops: [{ position: 0, color: '#f5b544' }, { position: 0.5, color: '#f5b544' }, { position: 0.5, color: '#2a2f36' }, { position: 1, color: '#2a2f36' }] },
  },
  {
    id: 'spotlight',
    name: 'Spotlight',
    blurb: 'Onboarding highlights, vignettes and glows: a RadialGradient that is bright at the focal point and fades out at the centre circle.',
    tries: [
      'Drag the large handle to move the centre circle, the small one to move the focal point.',
      'Raise <code>focalRadius</code> to widen the bright spot.',
    ],
    values: { ...GEO, kind: 'Radial', spread: 'PadSpread', centerX: 380, centerY: 190, centerRadius: 260, focalX: 380, focalY: 190, focalRadius: 0, stops: [{ position: 0, color: '#fff2c4' }, { position: 0.25, color: '#f5b544' }, { position: 0.6, color: '#5a2f1b' }, { position: 1, color: '#0d0f12' }] },
  },
  {
    id: 'spinner',
    name: 'Loading spinner',
    blurb: 'Loading indicators and colour wheels: a ConicalGradient sweeps colours around a centre. Fill a ring with it and rotate the angle.',
    tries: [
      'Turn on <code>animate</code>: a NumberAnimation turns <code>angle</code> forever.',
      'Drag the handle to move the centre off the middle of the ring.',
      'Add stops for a full colour wheel.',
    ],
    values: { ...GEO, kind: 'Conical', centerX: 320, centerY: 200, angle: 90, animate: true, stops: [{ position: 0, color: '#41cd52' }, { position: 0.7, color: '#0041cd52' }, { position: 1, color: '#0041cd52' }] },
  },
];

const stopLines = (stops: Stop[]) =>
  [...stops].sort((a, b) => a.position - b.position).map((s) => `GradientStop { position: ${num(s.position)}; color: ${str(s.color)} }`);

function rectGradient(v: Values) {
  return lines(
    'gradient: Gradient {',
    v.orientation === 'Horizontal' ? '    orientation: Gradient.Horizontal' : null,
    ...stopLines(v.stops as Stop[]).map((l) => '    ' + l),
    '}',
  );
}

function shapeGradient(v: Values) {
  const kind = String(v.kind);
  const spread = v.spread && v.spread !== 'PadSpread' && kind !== 'Conical' ? `    spread: ShapeGradient.${v.spread}` : null;
  const head =
    kind === 'Linear' ? [`    x1: ${num(v.x1)}; y1: ${num(v.y1)}`, `    x2: ${num(v.x2)}; y2: ${num(v.y2)}`]
    : kind === 'Radial' ? [`    centerX: ${num(v.centerX)}; centerY: ${num(v.centerY)}`, `    centerRadius: ${num(v.centerRadius)}`, `    focalX: ${num(v.focalX)}; focalY: ${num(v.focalY)}`, ...(Number(v.focalRadius) ? [`    focalRadius: ${num(v.focalRadius)}`] : [])]
    : [`    centerX: ${num(v.centerX)}; centerY: ${num(v.centerY)}`, `    angle: ${num(v.angle)}`];
  const anim = kind === 'Conical' && v.animate
    ? ['    NumberAnimation on angle { from: 360; to: 0; duration: 1200; loops: Animation.Infinite }']
    : [];
  return lines(`fillGradient: ${kind}Gradient {`, ...head, spread, ...anim, ...stopLines(v.stops as Stop[]).map((l) => '    ' + l), '}');
}

/** The ShapePath outline for each Shape example. */
function shapeElements(preset: string): string {
  const a = AREAS[preset];
  if (preset === 'stripes') {
    const r = a.r;
    return lines(
      `startX: ${a.x + r}; startY: ${a.y}`,
      `PathLine { x: ${a.x + a.w - r}; y: ${a.y} }`,
      `PathArc { x: ${a.x + a.w - r}; y: ${a.y + a.h}; radiusX: ${r}; radiusY: ${r} }`,
      `PathLine { x: ${a.x + r}; y: ${a.y + a.h} }`,
      `PathArc { x: ${a.x + r}; y: ${a.y}; radiusX: ${r}; radiusY: ${r} }`,
    );
  }
  if (preset === 'spinner') {
    return lines(
      '// a ring: two circles, and OddEvenFill leaves the middle empty',
      'PathAngleArc { centerX: 320; centerY: 200; radiusX: 100; radiusY: 100; startAngle: 0; sweepAngle: 360 }',
      'PathAngleArc { centerX: 320; centerY: 200; radiusX: 76; radiusY: 76; startAngle: 0; sweepAngle: 360 }',
    );
  }
  return lines('startX: 0; startY: 0', 'PathLine { x: 640; y: 0 }', 'PathLine { x: 640; y: 400 }', 'PathLine { x: 0; y: 400 }');
}

const PHOTO = `// a stand-in for a photo
Rectangle {
    anchors.fill: parent
    gradient: Gradient {
        GradientStop { position: 0; color: "#ff9a62" }
        GradientStop { position: 1; color: "#7b4bd6" }
    }
}
Rectangle { x: 400; y: 40; width: 150; height: 150; radius: 75; color: "#ffd36b" }
Rectangle { x: -120; y: 230; width: 520; height: 520; radius: 260; color: "#2f6b4f" }
Rectangle { x: 260; y: 280; width: 560; height: 560; radius: 280; color: "#24563f" }`;

export function code(v: Values, preset: string): string {
  const kind = String(v.kind);
  const a = AREAS[preset];
  let body: string;
  if (kind === 'Rectangle') {
    const geo = a.w === 640 && a.h === 400 ? 'anchors.fill: parent' : a.w === 640 ? `y: ${a.y}; width: ${a.w}; height: ${a.h}` : `x: ${a.x}; y: ${a.y}; width: ${a.w}; height: ${a.h}`;
    const rect = lines(
      'Rectangle {',
      `    ${geo}`,
      Number(v.radius) ? `    radius: ${num(v.radius)}` : null,
      indent(rectGradient(v)),
      preset === 'button' ? '\n    Text {\n        anchors.centerIn: parent\n        text: "Get started"\n        color: "white"\n        font.pixelSize: 26\n        font.bold: true\n    }' : null,
      '}',
    );
    body = preset === 'scrim'
      ? lines(PHOTO, '', '// the scrim', rect, '', 'Text {\n    x: 32; y: 320\n    text: "Northern Lights Tour"\n    color: "white"\n    font.pixelSize: 34\n    font.bold: true\n}\nText {\n    x: 32; y: 362\n    text: "6 nights · from $1,290"\n    color: "#d0d6de"\n    font.pixelSize: 18\n}')
      : rect;
  } else {
    body = lines(
      'Shape {',
      '    anchors.fill: parent',
      '',
      '    ShapePath {',
      '        strokeColor: "transparent"',
      indent(shapeGradient(v), 8),
      '',
      indent(shapeElements(preset), 8),
      '    }',
      '}',
    );
    if (preset === 'spotlight') body += '\n\nText {\n    x: 300; y: 172\n    text: "New: dark mode"\n    color: "#1a1206"\n    font.pixelSize: 30\n    font.bold: true\n}';
  }
  const mods = kind === 'Rectangle' ? ['QtQuick'] : ['QtQuick', 'QtQuick.Shapes'];
  return `${imports(...mods)}

Rectangle {
    width: 640
    height: 400
    color: "${preset === 'button' ? '#f2f4f7' : '#16191e'}"

${indent(body)}
}
`;
}

const RECT = new Set(['orientation', 'radius']);
export function showProp(name: string, v: Values, _preset: string): boolean {
  const kind = String(v.kind);
  if (RECT.has(name)) return kind === 'Rectangle';
  if (name === 'spread') return kind === 'Linear' || kind === 'Radial';
  if (name === 'centerRadius' || name === 'focalRadius') return kind === 'Radial';
  if (name === 'angle' || name === 'animate') return kind === 'Conical';
  return true;
}
