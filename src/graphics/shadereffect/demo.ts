import type { Values } from '../../lib/types';
import type { Preset } from '../types';
import { num, int, str, indent, lines, imports } from '../qmlgen.ts';

export const presets: Preset[] = [
  {
    id: 'ripple',
    name: 'Water ripple',
    blurb: 'Tap feedback, liquid transitions and game effects: a fragment shader samples the picture slightly off position, following a sine wave that spreads out from the tap.',
    tries: [
      '<b>Click the stage</b>: a TapHandler sets <code>center</code> and restarts the animation on <code>time</code>.',
      'Raise <code>amplitude</code> for a stronger distortion, <code>frequency</code> for tighter rings.',
      'Open <b>ripple.frag</b> in the code tabs: every <code>property</code> of the ShaderEffect is a uniform there, matched by name.',
    ],
    values: { amplitude: 0.025, frequency: 70 },
  },
  {
    id: 'flag',
    name: 'Waving flag',
    blurb: 'Banners, cloth, grass, water surfaces: a vertex shader moves the points of a GridMesh, and a fragment shader shades the folds.',
    tries: [
      'Lower <code>meshResolution</code> to 4: with few vertices the wave turns angular. A vertex shader can only move the points that exist.',
      'Change <code>waveAmplitude</code> and <code>waveFrequency</code>.',
      'Turn on <b>Guides</b> to see the mesh triangles.',
    ],
    values: { waveAmplitude: 16, waveFrequency: 9, meshResolution: 32 },
  },
  {
    id: 'dissolve',
    name: 'Dissolve transition',
    blurb: 'Screen transitions, day/night switches, "burn away" effects in games: blend two textures through a noise pattern with a glowing edge.',
    tries: [
      'Turn off <code>autoplay</code> and scrub <code>progress</code> by hand.',
      'Change <code>edgeColor</code> and <code>edge</code> for embers, ice or a magic glow.',
      'Raise <code>noiseScale</code> for finer grain.',
    ],
    values: { progress: 0.5, edge: 0.12, noiseScale: 7, edgeColor: '#ff9a3c', autoplay: true },
  },
  {
    id: 'filter',
    name: 'Photo filter',
    blurb: 'Camera apps and media players: sepia toning, vignette and animated film grain, all in a single pass over the picture.',
    tries: [
      'Drag <code>sepia</code>, <code>vignette</code> and <code>grain</code>. Each is one float uniform.',
      'The grain changes every frame because <code>time</code> is driven by a FrameAnimation.',
    ],
    values: { sepia: 0.7, vignette: 0.6, grain: 0.35 },
  },
  {
    id: 'pixelate',
    name: 'Privacy pixelate',
    blurb: 'Screen sharing, screenshots and demos: pixelate only part of the picture, such as a card number or a face, by passing the region as a rect uniform.',
    tries: [
      'Drag the dashed box to move the pixelated area, and its corner to resize it.',
      'Change <code>blockSize</code>: the shader samples one pixel per block.',
    ],
    values: { blockSize: 14, areaX: 0.2, areaY: 0.44, areaW: 0.67, areaH: 0.16 },
  },
  {
    id: 'plasma',
    name: 'Animated background',
    blurb: 'Login screens, music visualisers, ambient backgrounds: a shader with no source texture at all generates every pixel from maths, on the GPU, for almost no CPU cost.',
    tries: [
      'Pick three colours that match your brand.',
      'Change <code>speed</code> and <code>patternScale</code>.',
    ],
    values: { speed: 0.6, patternScale: 6, color1: '#0b1030', color2: '#7b4bd6', color3: '#41cd52' },
  },
];

// ---------- scenes (the textures the effects work on) ----------

export const PHOTO_ITEMS = `Rectangle {
    anchors.fill: parent
    gradient: Gradient {
        GradientStop { position: 0; color: "#ff9a62" }
        GradientStop { position: 1; color: "#7b4bd6" }
    }
}
Rectangle { x: 400; y: 40; width: 150; height: 150; radius: 75; color: "#ffd36b" }
Rectangle { x: -120; y: 230; width: 520; height: 520; radius: 260; color: "#2f6b4f" }
Rectangle { x: 260; y: 280; width: 560; height: 560; radius: 280; color: "#24563f" }`;

const NIGHT_ITEMS = `Rectangle {
    anchors.fill: parent
    gradient: Gradient {
        GradientStop { position: 0; color: "#0b1030" }
        GradientStop { position: 1; color: "#2a1f5c" }
    }
}
Repeater {
    model: 40
    Rectangle {
        x: (index * 157) % 640; y: (index * 71) % 230
        width: 3; height: 3; radius: 1.5
        color: "white"
    }
}
Rectangle { x: 400; y: 40; width: 150; height: 150; radius: 75; color: "#e8ecf5" }
Rectangle { x: -120; y: 230; width: 520; height: 520; radius: 260; color: "#16302a" }
Rectangle { x: 260; y: 280; width: 560; height: 560; radius: 280; color: "#10241f" }`;

const FLAG_ITEMS = `Column {
    Rectangle { width: 320; height: 67; color: "#41cd52" }
    Rectangle { width: 320; height: 66; color: "#ffffff" }
    Rectangle { width: 320; height: 67; color: "#1d2530" }
}
Text {
    anchors.centerIn: parent
    text: "Qt"
    color: "#1d2530"
    font.pixelSize: 64
    font.bold: true
}`;

const CARD_ITEMS = `Rectangle { anchors.fill: parent; color: "#eef1f5" }
Rectangle {
    x: 120; y: 80; width: 400; height: 240; radius: 20
    gradient: Gradient {
        orientation: Gradient.Horizontal
        GradientStop { position: 0; color: "#2b6fd6" }
        GradientStop { position: 1; color: "#7b4bd6" }
    }
    Text { x: 28; y: 24; text: "Qt Bank"; color: "white"; font.pixelSize: 22; font.bold: true }
    Rectangle { x: 28; y: 70; width: 52; height: 38; radius: 6; color: "#f5b544" }
    Text { x: 28; y: 124; text: "4242  4242  4242  4242"; color: "white"; font.pixelSize: 30; font.family: "Courier New"; font.bold: true }
    Text { x: 28; y: 190; text: "ADA KING"; color: "#dfe6f5"; font.pixelSize: 18 }
    Text { x: 300; y: 190; text: "08/29"; color: "#dfe6f5"; font.pixelSize: 18 }
}`;

function scene(id: string, items: string, x = 0, y = 0, w = 640, h = 400): string {
  const geo = w === 640 && h === 400 ? 'anchors.fill: parent' : `x: ${x}; y: ${y}; width: ${w}; height: ${h}`;
  return lines(
    'Item {',
    `    id: ${id}`,
    `    ${geo}`,
    indent(items),
    '}',
    `ShaderEffectSource {`,
    `    id: ${id}Texture`,
    `    sourceItem: ${id}`,
    `    hideSource: true      // draw it only through the effect`,
    `    visible: false`,
    '}',
  );
}

const FRAME = `FrameAnimation {
    running: true
    onTriggered: fx.time += frameTime
}`;

function root(bg: string, body: string) {
  return `${imports('QtQuick')}

Rectangle {
    width: 640
    height: 400
    color: "${bg}"

${indent(body)}
}
`;
}

/** Shader file names per example: what the Files tabs show and the runner bundles. */
export const SHADERS: Record<string, string[]> = {
  ripple: ['ripple.frag'],
  flag: ['wave.vert', 'wave.frag'],
  dissolve: ['dissolve.frag'],
  filter: ['filter.frag'],
  pixelate: ['pixelate.frag'],
  plasma: ['plasma.frag'],
};

function effect(v: Values, props: string[], shaders: string[], extra: string[] = [], geo = 'anchors.fill: parent'): string {
  const frag = shaders.find((s) => s.endsWith('.frag'));
  const vert = shaders.find((s) => s.endsWith('.vert'));
  void v;
  return lines(
    'ShaderEffect {',
    '    id: fx',
    `    ${geo}`,
    indent(props.join('\n')),
    vert ? `    vertexShader: "shaders/${vert}.qsb"` : null,
    frag ? `    fragmentShader: "shaders/${frag}.qsb"` : null,
    extra.length ? '\n' + indent(extra.join('\n')) : null,
    '}',
  );
}

export function code(v: Values, preset: string): string {
  const sh = SHADERS[preset];
  switch (preset) {
    case 'flag':
      return root('#16191e', lines(
        'Rectangle { x: 162; y: 100; width: 8; height: 290; radius: 4; color: "#9aa6b5" }   // the pole',
        '',
        scene('flag', FLAG_ITEMS, 170, 110, 320, 200),
        '',
        effect(v, [
          'property variant source: flagTexture',
          'property real time: 0',
          `property real amplitude: ${num(v.waveAmplitude)}`,
          `property real frequency: ${num(v.waveFrequency)}`,
          `mesh: GridMesh { resolution: Qt.size(${int(v.meshResolution)}, 4) }`,
        ], sh, [FRAME], 'x: 170; y: 110; width: 320; height: 200'),
      ));
    case 'dissolve':
      return root('#16191e', lines(
        scene('day', PHOTO_ITEMS),
        scene('night', NIGHT_ITEMS),
        '',
        effect(v, [
          'property variant from: dayTexture',
          'property variant to: nightTexture',
          `property real progress: ${num(v.progress)}`,
          `property real edge: ${num(v.edge)}`,
          `property real scale: ${num(v.noiseScale)}`,
          `property color edgeColor: ${str(v.edgeColor)}`,
        ], sh, v.autoplay ? [`SequentialAnimation on progress {
    loops: Animation.Infinite
    NumberAnimation { from: 0; to: 1; duration: 2500; easing.type: Easing.InOutQuad }
    PauseAnimation { duration: 600 }
    NumberAnimation { from: 1; to: 0; duration: 2500; easing.type: Easing.InOutQuad }
    PauseAnimation { duration: 600 }
}`] : []),
      ));
    case 'filter':
      return root('#16191e', lines(
        scene('photo', PHOTO_ITEMS),
        '',
        effect(v, [
          'property variant source: photoTexture',
          `property real sepia: ${num(v.sepia)}`,
          `property real vignette: ${num(v.vignette)}`,
          `property real grain: ${num(v.grain)}`,
          'property real time: 0',
        ], sh, [FRAME]),
      ));
    case 'pixelate':
      return root('#16191e', lines(
        scene('card', CARD_ITEMS),
        '',
        effect(v, [
          'property variant source: cardTexture',
          `property real blockSize: ${num(v.blockSize)}`,
          'property size itemSize: Qt.size(width, height)',
          `property rect area: Qt.rect(${num(v.areaX)}, ${num(v.areaY)}, ${num(v.areaW)}, ${num(v.areaH)})   // 0…1`,
        ], sh),
      ));
    case 'plasma':
      return root('#0b1030', effect(v, [
        'property real time: 0',
        `property real scale: ${num(v.patternScale)}`,
        `property color color1: ${str(v.color1)}`,
        `property color color2: ${str(v.color2)}`,
        `property color color3: ${str(v.color3)}`,
      ], sh, [`FrameAnimation {\n    running: true\n    onTriggered: fx.time += frameTime * ${num(v.speed)}\n}`]));
    case 'ripple':
    default:
      return root('#16191e', lines(
        scene('photo', PHOTO_ITEMS),
        '',
        effect(v, [
          'property variant source: photoTexture',
          'property real time: 0',
          `property real amplitude: ${num(v.amplitude, 3)}`,
          `property real frequency: ${num(v.frequency)}`,
          'property real aspect: width / height',
          'property point center: Qt.point(0.5, 0.5)',
        ], sh, [
          'NumberAnimation on time { id: ripple; from: 0; to: 6; duration: 6000 }',
          '',
          `TapHandler {
    onTapped: (point) => {
        fx.center = Qt.point(point.position.x / fx.width, point.position.y / fx.height)
        ripple.restart()
    }
}`,
        ]),
      ));
  }
}

const PER: Record<string, string[]> = {
  ripple: ['amplitude', 'frequency'],
  flag: ['waveAmplitude', 'waveFrequency', 'meshResolution'],
  dissolve: ['progress', 'edge', 'noiseScale', 'edgeColor', 'autoplay'],
  filter: ['sepia', 'vignette', 'grain'],
  pixelate: ['blockSize'],
  plasma: ['speed', 'patternScale', 'color1', 'color2', 'color3'],
};
const ALL = new Set(Object.values(PER).flat());
export function showProp(name: string, _v: Values, preset: string): boolean {
  if (ALL.has(name)) return PER[preset]?.includes(name) ?? false;
  return true;
}
