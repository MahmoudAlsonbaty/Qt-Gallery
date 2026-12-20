import type { Values } from '../../lib/types';
import type { Preset } from '../types';
import { num, int, str, indent, lines, imports } from '../qmlgen.ts';

export interface EmitterGeo { x: number; y: number; w: number; h: number }

/** Where each example's Emitter sits (the trail's follows the pointer). */
export const GEO: Record<string, EmitterGeo> = {
  fountain: { x: 310, y: 370, w: 20, h: 4 },
  like: { x: 320, y: 200, w: 1, h: 1 },
  confetti: { x: 0, y: -20, w: 640, h: 10 },
  snow: { x: -40, y: -20, w: 720, h: 10 },
  fire: { x: 280, y: 330, w: 80, h: 12 },
  trail: { x: 320, y: 200, w: 1, h: 1 },
};

export const BG: Record<string, string> = {
  fountain: '#0d1014', like: '#14161b', confetti: '#101820', snow: '#0e1a2b', fire: '#0b0907', trail: '#0b0c14',
};

export const presets: Preset[] = [
  {
    id: 'fountain',
    name: 'Fountain',
    blurb: 'The basic recipe: a ParticleSystem, an Emitter that launches particles upward, a Gravity affector that pulls them back down, and an ImageParticle that draws them.',
    tries: [
      'Watch the <b>alive</b> counter: it settles near <code>emitRate × lifeSpan / 1000</code>.',
      'Turn <code>gravity</code> to 0: particles fly straight until their lifeSpan ends.',
      'Raise <code>angleVariation</code> to spread the jet into a spray.',
    ],
    values: {
      emitRate: 260, lifeSpan: 2400, lifeSpanVariation: 400, size: 14, endSize: 6, sizeVariation: 4,
      angle: 270, angleVariation: 14, magnitude: 340, magnitudeVariation: 50, gravity: 300,
      color: '#5aa8ff', colorVariation: 0.15, alpha: 0.8, image: 'glowdot', entryEffect: 'Fade',
      rotationVariation: 0, rotationVelocityVariation: 0,
    },
  },
  {
    id: 'like',
    name: 'Like burst',
    blurb: 'Social apps reward a tap with a little explosion. The Emitter stays disabled and burst(40) fires a one-off batch when the heart is tapped.',
    tries: [
      '<b>Click the heart</b>. Each click calls <code>burst(40)</code>.',
      'Set <code>angleVariation</code> to 180 for a full circle, or lower it for a fan.',
      'Try <code>endSize</code> 0 so the sparks shrink away.',
    ],
    values: {
      emitRate: 0, lifeSpan: 800, lifeSpanVariation: 200, size: 18, endSize: 0, sizeVariation: 6,
      angle: 0, angleVariation: 180, magnitude: 170, magnitudeVariation: 70, gravity: 0,
      color: '#ff4d6d', colorVariation: 0.15, alpha: 1, image: 'star', entryEffect: 'Scale',
      rotationVariation: 180, rotationVelocityVariation: 0,
    },
  },
  {
    id: 'confetti',
    name: 'Confetti',
    blurb: 'Order placed, level complete, goal reached: hundreds of spinning, multicoloured particles fall from the top with burst().',
    tries: [
      'Press <b>Celebrate!</b> for another burst of 300.',
      '<code>colorVariation</code> 1 picks a random colour for every particle.',
      '<code>rotationVelocityVariation</code> makes each piece spin at its own speed.',
    ],
    values: {
      emitRate: 0, lifeSpan: 4500, lifeSpanVariation: 800, size: 20, endSize: -1, sizeVariation: 6,
      angle: 90, angleVariation: 35, magnitude: 160, magnitudeVariation: 100, gravity: 110,
      color: '#ff4d6d', colorVariation: 1, alpha: 1, image: 'star', entryEffect: 'None',
      rotationVariation: 180, rotationVelocityVariation: 360,
    },
  },
  {
    id: 'snow',
    name: 'Snow',
    blurb: 'Seasonal themes and calm backgrounds: a wide emitter above the scene, slow downward speed, and Wander for the side-to-side drift.',
    tries: [
      'Raise <code>wander</code> for windier flakes.',
      'More <code>sizeVariation</code> gives a feeling of depth.',
      'Lower <code>emitRate</code> for a light flurry.',
    ],
    values: {
      emitRate: 40, lifeSpan: 9000, lifeSpanVariation: 0, size: 10, endSize: -1, sizeVariation: 6,
      angle: 90, angleVariation: 8, magnitude: 45, magnitudeVariation: 20, gravity: 0, wander: 60,
      color: '#ffffff', colorVariation: 0, alpha: 0.85, image: 'glowdot', entryEffect: 'Fade',
      rotationVariation: 0, rotationVelocityVariation: 0,
    },
  },
  {
    id: 'fire',
    name: 'Fire',
    blurb: 'Games, campfire scenes, "hot" badges: large particles that rise and shrink, pushed around by Turbulence.',
    tries: [
      'Raise <code>turbulence</code>: the flame starts to flicker and lick.',
      'Make <code>endSize</code> bigger than <code>size</code> and it becomes smoke.',
      'Try a blue <code>color</code> for a gas flame.',
    ],
    values: {
      emitRate: 320, lifeSpan: 1100, lifeSpanVariation: 300, size: 40, endSize: 8, sizeVariation: 10,
      angle: 270, angleVariation: 10, magnitude: 130, magnitudeVariation: 40, gravity: 0, turbulence: 40,
      color: '#ff7a20', colorVariation: 0.08, alpha: 0.55, image: 'glowdot', entryEffect: 'Fade',
      rotationVariation: 0, rotationVelocityVariation: 0,
    },
  },
  {
    id: 'trail',
    name: 'Sparkle trail',
    blurb: 'Magic cursors, drag feedback and game pickups: the Emitter\'s position is bound to the pointer, so particles stream out wherever it goes.',
    tries: [
      '<b>Move the pointer over the stage</b>. When it leaves, the emitter goes back to its looping path.',
      'Short <code>lifeSpan</code> makes a tight trail, long makes a comet.',
    ],
    values: {
      emitRate: 400, lifeSpan: 700, lifeSpanVariation: 200, size: 14, endSize: 0, sizeVariation: 6,
      angle: 0, angleVariation: 180, magnitude: 30, magnitudeVariation: 20, gravity: 0,
      color: '#a58bff', colorVariation: 0.4, alpha: 1, image: 'star', entryEffect: 'Fade',
      rotationVariation: 180, rotationVelocityVariation: 90,
    },
  },
];

export const QT: Record<string, unknown> = {
  emitRate: 10, lifeSpan: 1000, lifeSpanVariation: 0, size: 16, endSize: -1, sizeVariation: 0,
  colorVariation: 0, alpha: 1, entryEffect: 'Fade', rotationVariation: 0, rotationVelocityVariation: 0,
};

const diff = (v: Values, k: string, f: (x: unknown) => string = num) => (String(v[k]) !== String(QT[k]) ? `${k}: ${f(v[k])}` : null);

function geo(g: EmitterGeo) {
  return g.w === 1 && g.h === 1 ? `x: ${g.x}; y: ${g.y}` : `x: ${g.x}; y: ${g.y}; width: ${g.w}; height: ${g.h}`;
}

export function code(v: Values, preset: string): string {
  const g = GEO[preset];
  const burstOnly = preset === 'like' || preset === 'confetti';
  const direction = lines(
    'velocity: AngleDirection {',
    `    angle: ${num(v.angle)}`,
    Number(v.angleVariation) ? `    angleVariation: ${num(v.angleVariation)}` : null,
    `    magnitude: ${num(v.magnitude)}`,
    Number(v.magnitudeVariation) ? `    magnitudeVariation: ${num(v.magnitudeVariation)}` : null,
    '}',
  );
  const emitter = lines(
    'Emitter {',
    '    id: emitter',
    '    system: sys',
    preset === 'trail'
      ? '    x: area.containsMouse ? area.mouseX : 320 + 220 * Math.cos(root.t)\n    y: area.containsMouse ? area.mouseY : 200 + 120 * Math.sin(2 * root.t)'
      : `    ${geo(g)}`,
    burstOnly ? '    enabled: false            // only burst() emits' : null,
    burstOnly ? null : `    emitRate: ${int(v.emitRate)}`,
    diff(v, 'lifeSpan', int) && '    ' + diff(v, 'lifeSpan', int),
    diff(v, 'lifeSpanVariation', int) && '    ' + diff(v, 'lifeSpanVariation', int),
    diff(v, 'size') && '    ' + diff(v, 'size'),
    diff(v, 'endSize') && '    ' + diff(v, 'endSize'),
    diff(v, 'sizeVariation') && '    ' + diff(v, 'sizeVariation'),
    indent(direction),
    '}',
  );
  const particle = lines(
    'ImageParticle {',
    '    system: sys',
    `    source: "qrc:///particleresources/${v.image}.png"`,
    `    color: ${str(v.color)}`,
    diff(v, 'colorVariation') && '    ' + diff(v, 'colorVariation'),
    diff(v, 'alpha') && '    ' + diff(v, 'alpha'),
    diff(v, 'rotationVariation') && '    ' + diff(v, 'rotationVariation'),
    diff(v, 'rotationVelocityVariation') && '    ' + diff(v, 'rotationVelocityVariation'),
    v.entryEffect !== 'Fade' ? `    entryEffect: ImageParticle.${v.entryEffect}` : null,
    '}',
  );
  const affectors = lines(
    Number(v.gravity) ? `Gravity {\n    system: sys\n    anchors.fill: parent\n    angle: 90\n    magnitude: ${num(v.gravity)}\n}` : null,
    preset === 'snow' && Number(v.wander) ? `Wander {\n    system: sys\n    anchors.fill: parent\n    xVariance: ${num(v.wander)}\n    pace: 60\n}` : null,
    preset === 'fire' && Number(v.turbulence) ? `Turbulence {\n    system: sys\n    anchors.fill: parent\n    strength: ${num(v.turbulence)}\n}` : null,
  );
  const extra =
    preset === 'like' ? `Rectangle {
    anchors.centerIn: parent
    width: 84; height: 84; radius: 42
    color: tap.pressed ? "#3a2030" : "#2a1d26"
    Text { anchors.centerIn: parent; text: "\\u2665"; color: "#ff4d6d"; font.pixelSize: 44 }
    TapHandler {
        id: tap
        onTapped: emitter.burst(40)
    }
}`
    : preset === 'confetti' ? `Button {
    anchors.centerIn: parent
    text: "Celebrate!"
    onClicked: emitter.burst(300)
}
Component.onCompleted: emitter.burst(300)`
    : preset === 'trail' ? `MouseArea {
    id: area
    anchors.fill: parent
    hoverEnabled: true
}
property real t: 0
NumberAnimation on t { from: 0; to: 2 * Math.PI; duration: 6000; loops: Animation.Infinite }`
    : preset === 'fire' ? 'Rectangle { x: 270; y: 342; width: 100; height: 14; radius: 7; color: "#3a2618" }   // the logs' : null;
  const mods = preset === 'confetti' ? ['QtQuick', 'QtQuick.Controls', 'QtQuick.Particles'] : ['QtQuick', 'QtQuick.Particles'];
  return `${imports(...mods)}

Rectangle {
${preset === 'trail' ? '    id: root\n' : ''}    width: 640
    height: 400
    color: "${BG[preset]}"

    ParticleSystem {
        id: sys
${v.running === false ? '        running: false\n' : ''}    }

${indent(particle)}

${indent(emitter)}
${affectors ? '\n' + indent(affectors) + '\n' : ''}${extra ? '\n' + indent(extra) + '\n' : ''}}
`;
}

export function showProp(name: string, _v: Values, preset: string): boolean {
  if (name === 'emitRate') return preset !== 'like' && preset !== 'confetti';
  if (name === 'wander') return preset === 'snow';
  if (name === 'turbulence') return preset === 'fire';
  return true;
}
