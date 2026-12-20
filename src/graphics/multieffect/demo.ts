import type { Values } from '../../lib/types';
import type { Preset } from '../types';
import { num, str, bool, indent, lines, imports } from '../qmlgen.ts';

/** Qt's defaults for MultiEffect. Only properties that differ are written. */
export const QT: Record<string, unknown> = {
  blurEnabled: false, blur: 0, blurMax: 32, blurMultiplier: 0,
  shadowEnabled: false, shadowBlur: 1, shadowColor: '#000000', shadowOpacity: 1,
  shadowHorizontalOffset: 0, shadowVerticalOffset: 0, shadowScale: 1,
  brightness: 0, contrast: 0, saturation: 0, colorization: 0, colorizationColor: '#ff0000',
  maskEnabled: false, maskThresholdMin: 0, maskSpreadAtMin: 0, maskInverted: false,
  autoPaddingEnabled: true,
};

export const presets: Preset[] = [
  {
    id: 'shadow',
    name: 'Card shadow',
    blurb: 'The most common effect in app UIs: a soft drop shadow that lifts a card off the background. Here it also rises on hover.',
    tries: [
      'Hover the card: a HoverHandler raises <code>shadowVerticalOffset</code> and <code>shadowBlur</code>, and Behaviors animate them.',
      'Set <code>shadowOpacity</code> low and <code>shadowBlur</code> high for a modern, diffuse shadow.',
      'Turn off <code>autoPaddingEnabled</code>: the shadow is cut off at the card\'s edges.',
    ],
    values: { shadowEnabled: true, shadowBlur: 0.9, shadowOpacity: 0.28, shadowVerticalOffset: 10, shadowHorizontalOffset: 0, shadowColor: '#1d2530', blurMax: 48, hoverLift: true },
  },
  {
    id: 'modal',
    name: 'Blur behind dialog',
    blurb: 'Modal dialogs and sheets: blurring and dimming what is behind keeps focus on the dialog while the context stays visible.',
    tries: [
      'Click <b>Close</b> and <b>Open dialog</b>: <code>blur</code> is bound to the dialog\'s visibility and animates.',
      'Raise <code>blurMax</code> for a stronger blur at the same <code>blur</code> value.',
      'Try <code>blurMultiplier</code>: it spreads the blur further, at the cost of quality.',
    ],
    values: { blurEnabled: true, blur: 1, blurMax: 48, brightness: -0.18, dialogOpen: true },
  },
  {
    id: 'disabled',
    name: 'Disabled state',
    blurb: 'Locked features, sold-out products, offline contacts: desaturate and fade an entire item tree with one effect instead of recolouring each part.',
    tries: [
      'Toggle <code>cardEnabled</code>: <code>saturation</code> and <code>brightness</code> animate between normal and disabled.',
      'Try <code>saturation</code> -0.6 instead of -1 for a "muted" rather than grey look.',
    ],
    values: { saturation: -1, brightness: 0.3, contrast: -0.25, cardEnabled: false },
  },
  {
    id: 'glow',
    name: 'Selection glow',
    blurb: 'Focus rings, selected tiles and neon accents: a shadow with no offset, a bright colour and a slightly larger scale becomes a glow.',
    tries: [
      'Change <code>shadowColor</code> to your accent colour.',
      'Raise <code>shadowScale</code> to push the glow further out.',
      'Turn on <code>pulse</code> to animate <code>shadowOpacity</code>.',
    ],
    values: { shadowEnabled: true, shadowColor: '#41cd52', shadowBlur: 1, shadowOpacity: 1, shadowScale: 1.12, shadowVerticalOffset: 0, blurMax: 40, pulse: false },
  },
  {
    id: 'avatar',
    name: 'Mask',
    blurb: 'Round avatars, squircle app icons, text filled with a picture and lists that fade out at the edges: the mask item\'s alpha decides which pixels of the source stay.',
    tries: [
      'Switch <code>maskShape</code> to Text: the photo now fills the letters.',
      'Pick Fade, the mask used to fade out the edges of scrolling lists, then move <code>maskThresholdMin</code> and <code>maskSpreadAtMin</code>: they only matter where the mask is partly transparent.',
      'Turn on <code>maskInverted</code> to punch the shape out instead.',
    ],
    values: { maskEnabled: true, maskShape: 'Circle', maskThresholdMin: 0.5, maskSpreadAtMin: 0.2 },
  },
  {
    id: 'tint',
    name: 'Brand tint',
    blurb: 'Hero images in brand colours, sepia "memories", night-mode photos: colorization tints the picture toward one colour.',
    tries: [
      'Drag <code>colorization</code> from 0 to 1.',
      'Combine with <code>contrast</code> and <code>brightness</code> for a duotone poster look.',
    ],
    values: { colorization: 0.8, colorizationColor: '#2b6fd6', contrast: 0.15, brightness: 0 },
  },
];

const GROUPS: Record<string, string[]> = {
  shadow: ['shadowEnabled', 'shadowColor', 'shadowBlur', 'shadowOpacity', 'shadowHorizontalOffset', 'shadowVerticalOffset', 'shadowScale', 'blurMax', 'autoPaddingEnabled', 'hoverLift'],
  modal: ['blurEnabled', 'blur', 'blurMax', 'blurMultiplier', 'brightness', 'dialogOpen'],
  disabled: ['saturation', 'brightness', 'contrast', 'cardEnabled'],
  glow: ['shadowEnabled', 'shadowColor', 'shadowBlur', 'shadowOpacity', 'shadowScale', 'blurMax', 'pulse'],
  avatar: ['maskEnabled', 'maskShape', 'maskThresholdMin', 'maskSpreadAtMin', 'maskInverted'],
  tint: ['colorization', 'colorizationColor', 'brightness', 'contrast', 'saturation'],
};

export function showProp(name: string, _v: Values, preset: string): boolean {
  return GROUPS[preset]?.includes(name) ?? false;
}

function fmt(k: string, v: unknown): string {
  if (typeof QT[k] === 'boolean') return bool(v);
  if (typeof QT[k] === 'string') return str(v);
  return num(v);
}

/** MultiEffect property lines that differ from Qt's defaults, minus the ones bound by hand. */
function effectLines(v: Values, preset: string, skip: string[] = []): string[] {
  return GROUPS[preset]
    .filter((k) => k in QT && !skip.includes(k) && String(v[k]) !== String(QT[k]))
    .map((k) => `${k}: ${fmt(k, v[k])}`);
}

const CARD = `Rectangle {
    id: card
    x: 170; y: 110
    width: 300; height: 180
    radius: 18
    color: "white"
    visible: false            // MultiEffect draws it

    Row {
        x: 20; y: 20
        spacing: 14
        Rectangle {
            width: 56; height: 56; radius: 28
            color: "#41cd52"
            Text { anchors.centerIn: parent; text: "AK"; color: "white"; font.pixelSize: 20; font.bold: true }
        }
        Column {
            spacing: 2
            Text { text: "Ada King"; color: "#1d2530"; font.pixelSize: 20; font.bold: true }
            Text { text: "Product designer"; color: "#6b7685"; font.pixelSize: 14 }
        }
    }
    Rectangle { x: 20; y: 96; width: 260; height: 10; radius: 5; color: "#e6e9ee" }
    Rectangle { x: 20; y: 116; width: 190; height: 10; radius: 5; color: "#e6e9ee" }
    Rectangle {
        x: 20; y: 140
        width: 96; height: 26; radius: 13
        color: "#41cd52"
        Text { anchors.centerIn: parent; text: "Follow"; color: "white"; font.pixelSize: 13; font.bold: true }
    }
}`;

const PHOTO = (id: string, hidden = true) => `Item {
    id: ${id}
    anchors.fill: parent
${hidden ? '    visible: false\n' : ''}
    // a stand-in for a photo
    Rectangle {
        anchors.fill: parent
        gradient: Gradient {
            GradientStop { position: 0; color: "#ff9a62" }
            GradientStop { position: 1; color: "#7b4bd6" }
        }
    }
    Rectangle { x: 400; y: 40; width: 150; height: 150; radius: 75; color: "#ffd36b" }
    Rectangle { x: -120; y: 230; width: 520; height: 520; radius: 260; color: "#2f6b4f" }
    Rectangle { x: 260; y: 280; width: 560; height: 560; radius: 280; color: "#24563f" }
}`;

const MASKS: Record<string, string> = {
  Circle: 'Rectangle { anchors.centerIn: parent; width: 240; height: 240; radius: 120 }',
  Squircle: 'Rectangle { anchors.centerIn: parent; width: 240; height: 240; radius: 64 }',
  Text: 'Text {\n    anchors.centerIn: parent\n    text: "QUICK"\n    font.pixelSize: 170\n    font.weight: Font.Black\n}',
  Fade: 'Rectangle {\n    anchors.fill: parent\n    gradient: Gradient {\n        GradientStop { position: 0; color: "transparent" }\n        GradientStop { position: 0.3; color: "white" }\n        GradientStop { position: 0.7; color: "white" }\n        GradientStop { position: 1; color: "transparent" }\n    }\n}',
};

function root(bg: string, body: string, extra: string[] = []) {
  return `${imports('QtQuick', 'QtQuick.Effects', ...extra)}

Rectangle {
    width: 640
    height: 400
    color: "${bg}"

${indent(body)}
}
`;
}

export function code(v: Values, preset: string): string {
  switch (preset) {
    case 'shadow': {
      const lift = !!v.hoverLift;
      const skip = lift ? ['shadowVerticalOffset', 'shadowBlur'] : [];
      return root('#eef1f5', lines(
        CARD,
        '',
        'MultiEffect {',
        '    source: card',
        '    anchors.fill: card',
        indent(effectLines(v, preset, skip).join('\n')),
        lift ? `    shadowVerticalOffset: hover.hovered ? ${num(Number(v.shadowVerticalOffset) + 12)} : ${num(v.shadowVerticalOffset)}` : null,
        lift ? `    shadowBlur: hover.hovered ? 1 : ${num(v.shadowBlur)}` : null,
        lift ? '    Behavior on shadowVerticalOffset { NumberAnimation { duration: 200 } }' : null,
        lift ? '    Behavior on shadowBlur { NumberAnimation { duration: 200 } }' : null,
        lift ? '\n    HoverHandler { id: hover }' : null,
        '}',
      ));
    }
    case 'modal': {
      const open = !!v.dialogOpen;
      return root('#16191e', lines(
        PHOTO('scene'),
        '',
        'MultiEffect {',
        '    source: scene',
        '    anchors.fill: scene',
        indent(effectLines(v, preset, ['blur', 'brightness']).join('\n')),
        `    blur: dialog.visible ? ${num(v.blur)} : 0`,
        `    brightness: dialog.visible ? ${num(v.brightness)} : 0`,
        '    Behavior on blur { NumberAnimation { duration: 250 } }',
        '    Behavior on brightness { NumberAnimation { duration: 250 } }',
        '}',
        '',
        'Rectangle {',
        '    id: dialog',
        `    visible: ${open}`,
        '    anchors.centerIn: parent',
        '    width: 320; height: 170; radius: 16',
        '    color: "white"',
        '    Column {',
        '        anchors.centerIn: parent',
        '        spacing: 10',
        '        Text { text: "Delete 3 photos?"; font.pixelSize: 22; font.bold: true; color: "#1d2530" }',
        '        Text { text: "This can\'t be undone."; font.pixelSize: 15; color: "#6b7685" }',
        '        Button { text: "Close"; onClicked: dialog.visible = false }',
        '    }',
        '}',
        '',
        'Button {',
        '    anchors { left: parent.left; bottom: parent.bottom; margins: 16 }',
        '    text: "Open dialog"',
        '    onClicked: dialog.visible = true',
        '}',
      ), ['QtQuick.Controls']);
    }
    case 'disabled': {
      return root('#eef1f5', lines(
        CARD.replace('    visible: false            // MultiEffect draws it', `    enabled: ${bool(v.cardEnabled)}\n    visible: false            // MultiEffect draws it`),
        '',
        'MultiEffect {',
        '    source: card',
        '    anchors.fill: card',
        `    saturation: card.enabled ? 0 : ${num(v.saturation)}`,
        `    brightness: card.enabled ? 0 : ${num(v.brightness)}`,
        `    contrast: card.enabled ? 0 : ${num(v.contrast)}`,
        '    Behavior on saturation { NumberAnimation { duration: 300 } }',
        '    Behavior on brightness { NumberAnimation { duration: 300 } }',
        '    Behavior on contrast { NumberAnimation { duration: 300 } }',
        '}',
        '',
        'TapHandler { onTapped: card.enabled = !card.enabled }',
      ));
    }
    case 'glow': {
      const pulse = !!v.pulse;
      return root('#0d1014', lines(
        'Rectangle {',
        '    id: tile',
        '    anchors.centerIn: parent',
        '    width: 150; height: 150; radius: 36',
        '    visible: false',
        '    gradient: Gradient {',
        '        GradientStop { position: 0; color: "#2b3340" }',
        '        GradientStop { position: 1; color: "#161b22" }',
        '    }',
        '    border.color: "#3a4452"',
        '    Text { anchors.centerIn: parent; text: "Qt"; color: "white"; font.pixelSize: 56; font.bold: true }',
        '}',
        '',
        'MultiEffect {',
        '    source: tile',
        '    anchors.fill: tile',
        indent(effectLines(v, preset, pulse ? ['shadowOpacity'] : []).join('\n')),
        pulse ? `    SequentialAnimation on shadowOpacity {\n        loops: Animation.Infinite\n        NumberAnimation { to: 0.25; duration: 900; easing.type: Easing.InOutSine }\n        NumberAnimation { to: ${num(v.shadowOpacity)}; duration: 900; easing.type: Easing.InOutSine }\n    }` : null,
        '}',
      ));
    }
    case 'avatar': {
      return root('#16191e', lines(
        PHOTO('photo'),
        '',
        'Item {',
        '    id: mask',
        '    anchors.fill: parent',
        '    visible: false',
        '    layer.enabled: true       // a mask source must be a texture',
        indent(MASKS[String(v.maskShape)] ?? MASKS.Circle),
        '}',
        '',
        'MultiEffect {',
        '    source: photo',
        '    anchors.fill: photo',
        '    maskSource: mask',
        indent(effectLines(v, preset).join('\n')),
        '}',
      ));
    }
    case 'tint':
    default:
      return root('#16191e', lines(
        PHOTO('photo'),
        '',
        'MultiEffect {',
        '    source: photo',
        '    anchors.fill: photo',
        indent(effectLines(v, preset).join('\n')),
        '}',
      ));
  }
}
