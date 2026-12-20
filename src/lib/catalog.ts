// The full map of the gallery. Items without a page yet show as "soon" in the sidebar,
// so the whole Qt Quick surface stays visible while pages are being written.

export interface CatalogItem {
  name: string;
  slug: string;
}
export interface Category {
  id: string;
  title: string;
  blurb: string;
  icon: string; // an SVG path (24×24 viewBox)
  items: CatalogItem[];
}

const it = (...names: string[]): CatalogItem[] =>
  names.map((name) => ({ name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-') }));

export const categories: Category[] = [
  {
    id: 'basics', title: 'Basics', blurb: 'The QtQuick building blocks every scene is made of.',
    icon: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    items: it('Item', 'Rectangle', 'Text', 'Image', 'AnimatedImage', 'BorderImage', 'MouseArea', 'TapHandler', 'DragHandler', 'HoverHandler', 'PinchHandler', 'WheelHandler', 'Flickable', 'FocusScope'),
  },
  {
    id: 'buttons', title: 'Buttons', blurb: 'Everything you press, check or toggle.',
    icon: 'M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM8 12h8',
    items: it('Button', 'RoundButton', 'ToolButton', 'DelayButton', 'CheckBox', 'RadioButton', 'Switch', 'AbstractButton', 'ButtonGroup'),
  },
  {
    id: 'input', title: 'Input', blurb: 'Pick numbers, type text, choose from lists.',
    icon: 'M3 12h18M14 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M3 6h6M3 18h10',
    items: it('Slider', 'RangeSlider', 'Dial', 'SpinBox', 'TextField', 'TextArea', 'TextInput', 'TextEdit', 'ComboBox', 'Tumbler', 'SearchField'),
  },
  {
    id: 'indicators', title: 'Indicators', blurb: 'Progress, busy states and scroll position.',
    icon: 'M4 12h10M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0',
    items: it('ProgressBar', 'BusyIndicator', 'PageIndicator', 'ScrollBar', 'ScrollIndicator', 'ToolTip'),
  },
  {
    id: 'containers', title: 'Containers', blurb: 'Pages, panes, tabs and navigation stacks.',
    icon: 'M3 5h18v14H3zM3 9h18M8 9v10',
    items: it('Pane', 'Frame', 'GroupBox', 'ScrollView', 'Page', 'ToolBar', 'TabBar', 'SplitView', 'StackView', 'SwipeView'),
  },
  {
    id: 'popups', title: 'Popups & Dialogs', blurb: 'Overlays, menus, drawers and native dialogs.',
    icon: 'M6 4h12v10H6zM3 8v12h12',
    items: it('Popup', 'Dialog', 'Drawer', 'Menu', 'MenuBar', 'FileDialog', 'ColorDialog', 'FontDialog', 'FolderDialog', 'MessageDialog'),
  },
  {
    id: 'layouts', title: 'Layouts', blurb: 'Positioners, layouts and anchors.',
    icon: 'M3 4h18v4H3zM3 10h8v10H3zM13 10h8v10h-8z',
    items: it('Anchors', 'Row', 'Column', 'Grid', 'Flow', 'RowLayout', 'ColumnLayout', 'GridLayout', 'StackLayout'),
  },
  {
    id: 'views', title: 'Views & Models', blurb: 'Lists, grids, tables and trees fed by models.',
    icon: 'M4 5h16M4 10h16M4 15h16M4 20h10',
    items: it('ListView', 'GridView', 'PathView', 'Repeater', 'TableView', 'TreeView', 'HorizontalHeaderView', 'ListModel', 'ObjectModel', 'DelegateChooser'),
  },
  {
    id: 'animation', title: 'Animation', blurb: 'Make things move: animations, states and transitions.',
    icon: 'M3 17c4 0 5-10 9-10s5 10 9 10',
    items: it('NumberAnimation', 'PropertyAnimation', 'ColorAnimation', 'RotationAnimation', 'SpringAnimation', 'SmoothedAnimation', 'Behavior', 'States', 'Transition', 'AnchorAnimation', 'SequentialAnimation', 'ParallelAnimation', 'PauseAnimation'),
  },
  {
    id: 'graphics', title: 'Graphics & Effects', blurb: 'Vector shapes, canvas painting and shader effects.',
    icon: 'M12 3l9 16H3z',
    items: it('Shape', 'Canvas', 'Gradient', 'MultiEffect', 'ShaderEffect', 'ParticleSystem'),
  },
];

export const categoryById = Object.fromEntries(categories.map((c) => [c.id, c]));
export const totalComponents = categories.reduce((n, c) => n + c.items.length, 0);
