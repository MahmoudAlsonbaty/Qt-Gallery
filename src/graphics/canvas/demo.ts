import type { Values } from '../../lib/types';
import type { Preset } from '../types';
import { num, int, str, bool, indent, lines, imports } from '../qmlgen.ts';

// Each example's onPaint body is plain JavaScript that runs unchanged in QML's Context2D and
// in the browser's canvas, so the preview executes exactly the code that is shown.

export interface CanvasProp { name: string; type: 'real' | 'int' | 'color' | 'bool' | 'var'; key?: string }

interface Example {
  props: CanvasProp[];
  paint: string;
  /** Extra QML inside the Canvas (MouseArea, Behavior, …). */
  inside?: (v: Values) => string;
  /** QML after the Canvas (Timer, Button, …). */
  after?: (v: Values) => string;
  /** Repaint wiring is the example's own (mouse, timer). */
  manual?: boolean;
  imports?: string[];
}

export const presets: Preset[] = [
  {
    id: 'gauge',
    name: 'Speedometer',
    blurb: 'Dashboards, car UIs and fitness apps: an arc gauge with ticks, a needle and a label, all drawn with arc(), lineTo() and fillText().',
    tries: [
      'Drag <code>value</code>: each change calls <code>requestPaint()</code>, which runs <code>onPaint</code> again (watch the paint counter).',
      'Turn <b>off</b> <code>repaintOnChange</code> and move <code>value</code> again. Nothing happens: a Canvas never repaints by itself.',
      'Press <b>requestPaint()</b> under the stage to repaint by hand.',
    ],
    values: { value: 72, accent: '#41cd52', lineWidth: 18 },
  },
  {
    id: 'sparkline',
    name: 'Sparkline',
    blurb: 'Stock tickers, server monitors and analytics cards: a quick line chart from an array, optionally smoothed with bezierCurveTo() and filled with a gradient.',
    tries: [
      'Toggle <code>smooth</code>: straight <code>lineTo()</code> segments versus <code>bezierCurveTo()</code>.',
      'Press <b>New data</b>. Replacing the array fires <code>onSamplesChanged</code>; pushing into it would not.',
      'Toggle <code>fillArea</code> for the gradient under the line.',
    ],
    values: { samples: [0.4, 0.46, 0.38, 0.55, 0.5, 0.68, 0.6, 0.72, 0.66, 0.84, 0.76, 0.9], accent: '#5aa8ff', lineWidth: 3, smooth: true, fillArea: true },
  },
  {
    id: 'signature',
    name: 'Signature pad',
    blurb: 'Delivery apps, forms and whiteboards: a MouseArea records points while you drag and the Canvas redraws every stroke.',
    tries: [
      'Sign on the stage with the mouse or a finger.',
      'Change <code>penWidth</code> and <code>penColor</code>: every stroke is redrawn from the stored points.',
      'Look at the code: the strokes are pushed into an array, so the handlers call <code>requestPaint()</code> themselves.',
    ],
    values: { penColor: '#1d2a3a', penWidth: 4 },
  },
  {
    id: 'donut',
    name: 'Donut chart',
    blurb: 'Budget apps and reports: slices drawn with two arcs each, a legend from fillText(), and hover hit-testing done with a bit of trigonometry.',
    tries: [
      'Hover a slice: the MouseArea works out which slice is under the pointer and the Canvas grows it.',
      'Change <code>holeRatio</code>. At 0 it becomes a pie chart.',
    ],
    values: { holeRatio: 0.58 },
  },
  {
    id: 'clock',
    name: 'Analog clock',
    blurb: 'Clocks, timers and live meters: a Timer calls requestPaint() and onPaint reads the current time. translate() and rotate() keep the maths simple.',
    tries: [
      'Turn on <code>sweep</code>: the Timer fires every 50 ms and the second hand glides instead of ticking.',
      'Watch the paint counter climb: once per Timer tick.',
    ],
    values: { accent: '#ff7a59', showSeconds: true, sweep: false },
  },
];

const EX: Record<string, Example> = {
  gauge: {
    props: [{ name: 'value', type: 'real' }, { name: 'accent', type: 'color' }, { name: 'lineWidth', type: 'real' }],
    inside: () => 'Behavior on value { NumberAnimation { duration: 500; easing.type: Easing.OutCubic } }',
    paint: `const ctx = getContext("2d")
ctx.reset()
const cx = width / 2, cy = height / 2 + 30, r = 150
const start = Math.PI * 0.75, end = Math.PI * 2.25
const angle = start + (end - start) * value / 100

ctx.lineCap = "round"
ctx.lineWidth = lineWidth
ctx.strokeStyle = "#2a3038"          // track
ctx.beginPath()
ctx.arc(cx, cy, r, start, end)
ctx.stroke()

ctx.strokeStyle = accent             // value
ctx.beginPath()
ctx.arc(cx, cy, r, start, angle)
ctx.stroke()

ctx.lineWidth = 2                    // ticks
ctx.strokeStyle = "#6b7685"
for (let i = 0; i <= 10; ++i) {
    const a = start + (end - start) * i / 10
    const r1 = r - lineWidth / 2 - 8, r2 = r1 - (i % 5 ? 8 : 16)
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1)
    ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2)
    ctx.stroke()
}

ctx.strokeStyle = "white"            // needle
ctx.lineWidth = 4
ctx.beginPath()
ctx.moveTo(cx, cy)
ctx.lineTo(cx + Math.cos(angle) * (r - 45), cy + Math.sin(angle) * (r - 45))
ctx.stroke()
ctx.fillStyle = "white"
ctx.beginPath()
ctx.arc(cx, cy, 9, 0, Math.PI * 2)
ctx.fill()

ctx.font = "bold 38px sans-serif"    // label
ctx.textAlign = "center"
ctx.fillText(Math.round(value), cx, cy + 80)
ctx.font = "16px sans-serif"
ctx.fillStyle = "#8b93a0"
ctx.fillText("km/h", cx, cy + 104)`,
  },
  sparkline: {
    props: [
      { name: 'samples', type: 'var' }, { name: 'accent', type: 'color' }, { name: 'lineWidth', type: 'real' },
      { name: 'smooth', type: 'bool' }, { name: 'fillArea', type: 'bool' },
    ],
    paint: `const ctx = getContext("2d")
ctx.reset()
const pad = 50, n = samples.length
const xAt = i => pad + i * (width - 2 * pad) / (n - 1)
const yAt = s => height - pad - s * (height - 2 * pad)

ctx.beginPath()
ctx.moveTo(xAt(0), yAt(samples[0]))
for (let i = 1; i < n; ++i) {
    if (smooth) {
        const mx = (xAt(i - 1) + xAt(i)) / 2
        ctx.bezierCurveTo(mx, yAt(samples[i - 1]), mx, yAt(samples[i]), xAt(i), yAt(samples[i]))
    } else {
        ctx.lineTo(xAt(i), yAt(samples[i]))
    }
}
ctx.lineWidth = lineWidth
ctx.lineJoin = "round"
ctx.strokeStyle = accent
ctx.stroke()

if (fillArea) {
    ctx.lineTo(xAt(n - 1), height - pad)
    ctx.lineTo(xAt(0), height - pad)
    ctx.closePath()
    const g = ctx.createLinearGradient(0, pad, 0, height - pad)
    g.addColorStop(0, accent)
    g.addColorStop(1, "transparent")
    ctx.globalAlpha = 0.3
    ctx.fillStyle = g
    ctx.fill()
    ctx.globalAlpha = 1
}

const last = samples[n - 1]            // marker and label
ctx.fillStyle = accent
ctx.beginPath()
ctx.arc(xAt(n - 1), yAt(last), 7, 0, Math.PI * 2)
ctx.fill()
ctx.fillStyle = "white"
ctx.font = "bold 22px sans-serif"
ctx.textAlign = "right"
ctx.fillText("$" + (last * 200).toFixed(2), width - pad, pad - 14)`,
  },
  signature: {
    manual: true,
    imports: ['QtQuick.Controls'],
    props: [{ name: 'penColor', type: 'color' }, { name: 'penWidth', type: 'real' }, { name: 'strokes', type: 'var', key: '__strokes' }],
    paint: `const ctx = getContext("2d")
ctx.reset()
ctx.fillStyle = "#f7f4ec"                // paper
ctx.fillRect(0, 0, width, height)
ctx.strokeStyle = "#c9c2b0"              // signing line
ctx.lineWidth = 1
ctx.beginPath()
ctx.moveTo(60, 300)
ctx.lineTo(width - 60, 300)
ctx.stroke()
ctx.fillStyle = "#a59d88"
ctx.font = "16px sans-serif"
ctx.fillText("Sign here", 60, 326)

ctx.lineCap = "round"
ctx.lineJoin = "round"
ctx.lineWidth = penWidth
ctx.strokeStyle = penColor
for (const stroke of strokes) {
    ctx.beginPath()
    ctx.moveTo(stroke[0].x, stroke[0].y)
    for (const p of stroke)
        ctx.lineTo(p.x, p.y)
    ctx.stroke()
}`,
    inside: () => `MouseArea {
    anchors.fill: parent
    onPressed: (mouse) => {
        canvas.strokes.push([Qt.point(mouse.x, mouse.y)])
        canvas.requestPaint()   // pushing into an array doesn't notify
    }
    onPositionChanged: (mouse) => {
        canvas.strokes[canvas.strokes.length - 1].push(Qt.point(mouse.x, mouse.y))
        canvas.requestPaint()
    }
}`,
    after: () => `Button {
    anchors { right: parent.right; top: parent.top; margins: 16 }
    text: "Clear"
    onClicked: {
        canvas.strokes = []
        canvas.requestPaint()
    }
}`,
  },
  donut: {
    props: [{ name: 'slices', type: 'var', key: '__slices' }, { name: 'holeRatio', type: 'real' }, { name: 'hovered', type: 'int', key: '__hovered' }],
    paint: `const ctx = getContext("2d")
ctx.reset()
const cx = 210, cy = height / 2, r = 140
const total = slices.reduce((sum, s) => sum + s.value, 0)

let a = -Math.PI / 2
slices.forEach((s, i) => {
    const sweep = s.value / total * Math.PI * 2
    const grow = i === hovered ? 12 : 0
    ctx.beginPath()
    ctx.arc(cx, cy, r + grow, a, a + sweep)
    ctx.arc(cx, cy, r * holeRatio, a + sweep, a, true)
    ctx.closePath()
    ctx.fillStyle = s.color
    ctx.globalAlpha = hovered < 0 || i === hovered ? 1 : 0.45
    ctx.fill()
    a += sweep
})
ctx.globalAlpha = 1

ctx.textAlign = "center"                 // centre label
ctx.fillStyle = "white"
const shown = hovered < 0 ? total : slices[hovered].value
ctx.font = "bold 30px sans-serif"
if (holeRatio > 0.3) ctx.fillText("$" + shown, cx, cy + 6)
ctx.font = "14px sans-serif"
ctx.fillStyle = "#8b93a0"
if (holeRatio > 0.3) ctx.fillText(hovered < 0 ? "per month" : slices[hovered].label, cx, cy + 30)

ctx.textAlign = "left"                   // legend
slices.forEach((s, i) => {
    const y = 110 + i * 44
    ctx.fillStyle = s.color
    ctx.fillRect(410, y - 14, 18, 18)
    ctx.fillStyle = i === hovered ? "white" : "#b8c0cc"
    ctx.font = (i === hovered ? "bold " : "") + "17px sans-serif"
    ctx.fillText(s.label + "  " + Math.round(s.value / total * 100) + "%", 440, y)
})`,
    inside: () => `MouseArea {
    anchors.fill: parent
    hoverEnabled: true
    onPositionChanged: (mouse) => {
        const dx = mouse.x - 210, dy = mouse.y - canvas.height / 2
        const d = Math.sqrt(dx * dx + dy * dy)
        let hit = -1
        if (d <= 152 && d >= 140 * canvas.holeRatio) {
            let a = Math.atan2(dy, dx) + Math.PI / 2   // 0 at 12 o'clock
            if (a < 0) a += Math.PI * 2
            const total = canvas.slices.reduce((sum, s) => sum + s.value, 0)
            let acc = 0
            for (let i = 0; i < canvas.slices.length && hit < 0; ++i) {
                acc += canvas.slices[i].value / total * Math.PI * 2
                if (a < acc) hit = i
            }
        }
        canvas.hovered = hit
    }
    onExited: canvas.hovered = -1
}`,
  },
  clock: {
    manual: true,
    props: [{ name: 'accent', type: 'color' }, { name: 'showSeconds', type: 'bool' }],
    paint: `const ctx = getContext("2d")
ctx.reset()
const now = new Date()
const r = 165
ctx.translate(width / 2, height / 2)       // (0, 0) is now the centre

ctx.fillStyle = "#1f242b"                    // face
ctx.beginPath()
ctx.arc(0, 0, r, 0, Math.PI * 2)
ctx.fill()

ctx.strokeStyle = "#9aa6b5"                  // minute and hour marks
for (let i = 0; i < 60; ++i) {
    ctx.lineWidth = i % 5 ? 1.5 : 4
    ctx.beginPath()
    ctx.moveTo(0, -r + 10)
    ctx.lineTo(0, -r + (i % 5 ? 18 : 28))
    ctx.stroke()
    ctx.rotate(Math.PI / 30)
}

function hand(turns, length, lineWidth, color) {
    ctx.save()
    ctx.rotate(turns * Math.PI * 2)
    ctx.strokeStyle = color
    ctx.lineWidth = lineWidth
    ctx.lineCap = "round"
    ctx.beginPath()
    ctx.moveTo(0, 16)
    ctx.lineTo(0, -length)
    ctx.stroke()
    ctx.restore()
}
const s = now.getSeconds() + now.getMilliseconds() / 1000
const m = now.getMinutes() + s / 60
const h = now.getHours() % 12 + m / 60
hand(h / 12, r * 0.5, 9, "white")
hand(m / 60, r * 0.75, 6, "white")
if (showSeconds)
    hand(Math.floor(s * (sweep ? 20 : 1)) / (sweep ? 20 : 1) / 60, r * 0.85, 2.5, accent)

ctx.fillStyle = accent
ctx.beginPath()
ctx.arc(0, 0, 7, 0, Math.PI * 2)
ctx.fill()`,
    after: (v) => `Timer {
    interval: ${v.sweep ? 50 : 1000}${v.sweep ? '                 // 20 fps: the second hand glides' : ''}
    running: true
    repeat: true
    onTriggered: canvas.requestPaint()
}`,
  },
};
// The clock reads `sweep` too.
EX.clock.props.push({ name: 'sweep', type: 'bool' });

export const SLICES = [
  { label: 'Rent', value: 1200, color: '#5aa8ff' },
  { label: 'Food', value: 520, color: '#41cd52' },
  { label: 'Transport', value: 260, color: '#f5b544' },
  { label: 'Fun', value: 310, color: '#ff7ab6' },
  { label: 'Savings', value: 450, color: '#a58bff' },
];

export function example(preset: string) {
  return EX[preset] ?? EX.gauge;
}

/** The values each canvas property takes in the preview. */
export function args(v: Values, preset: string, live: { strokes?: { x: number; y: number }[][]; hovered?: number; value?: number }) {
  const ex = example(preset);
  return ex.props.map((p) => {
    if (p.name === 'strokes') return live.strokes ?? [];
    if (p.name === 'slices') return SLICES;
    if (p.name === 'hovered') return live.hovered ?? -1;
    if (p.name === 'value' && live.value !== undefined) return live.value;
    return v[p.name];
  });
}

function propLine(p: CanvasProp, v: Values): string {
  switch (p.name) {
    case 'strokes': return 'property var strokes: []         // one array of points per stroke';
    case 'hovered': return 'property int hovered: -1';
    case 'slices':
      return `property var slices: [\n${SLICES.map((s) => `    { label: ${str(s.label)}, value: ${s.value}, color: ${str(s.color)} }`).join(',\n')}\n]`;
    case 'samples': return `property var samples: [${(v.samples as number[]).map((s) => num(s)).join(', ')}]`;
  }
  const val = v[p.name];
  const lit = p.type === 'color' ? str(val) : p.type === 'bool' ? bool(val) : p.type === 'int' ? int(val) : num(val);
  return `property ${p.type} ${p.name}: ${lit}`;
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export function code(v: Values, preset: string): string {
  const ex = example(preset);
  const strategy = v.renderStrategy !== 'Immediate' ? `renderStrategy: Canvas.${v.renderStrategy}` : null;
  const target = v.renderTarget !== 'Image' ? `renderTarget: Canvas.${v.renderTarget}` : null;
  const handlers = ex.manual
    ? preset === 'donut' ? [] : []
    : v.repaintOnChange
      ? ex.props.filter((p) => !p.key).map((p) => `on${cap(p.name)}Changed: requestPaint()`)
      : ['// no on…Changed: requestPaint() here, so changes are not drawn'];
  if (preset === 'donut') handlers.splice(0, handlers.length, ...(v.repaintOnChange ? ['onHoleRatioChanged: requestPaint()', 'onHoveredChanged: requestPaint()'] : ['// no on…Changed: requestPaint() here, so changes are not drawn']));
  const body = lines(
    'Canvas {',
    '    id: canvas',
    '    anchors.fill: parent',
    strategy && '    ' + strategy,
    target && '    ' + target,
    indent(ex.props.map((p) => propLine(p, v)).join('\n')),
    '',
    indent(handlers.join('\n')),
    ex.inside ? '\n' + indent(ex.inside(v)) : null,
    '',
    '    onPaint: {',
    indent(ex.paint, 8),
    '    }',
    '}',
    ex.after ? '\n' + ex.after(v) : null,
  );
  const bg = preset === 'signature' ? '#f7f4ec' : '#16191e';
  return `${imports('QtQuick', ...(ex.imports ?? []))}

Rectangle {
    width: 640
    height: 400
    color: "${bg}"

${indent(body)}
}
`;
}

const PER: Record<string, string[]> = {
  gauge: ['value', 'accent', 'lineWidth'],
  sparkline: ['accent', 'lineWidth', 'smooth', 'fillArea'],
  signature: ['penColor', 'penWidth'],
  donut: ['holeRatio'],
  clock: ['accent', 'showSeconds', 'sweep'],
};
const ALL = new Set(Object.values(PER).flat());

export function showProp(name: string, _v: Values, preset: string): boolean {
  if (ALL.has(name)) return PER[preset]?.includes(name) ?? false;
  if (name === 'repaintOnChange') return !example(preset).manual;
  return true;
}
