# Qt Quick Gallery

An interactive visual reference for Qt 6 Qt Quick and Qt Quick Controls. Each component page has:

- a **live stage**: a web replica rendered in the Basic, Material, Universal or Fusion style, light or dark
- a **props panel**: change properties and see the component and the code update together
- a **live snippet**: only the properties that differ from Qt's defaults, with changed lines flashing, plus a full runnable `main.qml`
- a **signal console**: which handlers fire, and in what order
- an **anatomy view**: the `background`, `contentItem` and `handle` delegate parts you override to restyle a control
- a lesson with recipes, version notes and common pitfalls

Built with Astro + Svelte 5 and deployed to GitHub Pages.

## Develop

```sh
npm install
npm run dev        # http://localhost:4321/Qt-Gallery
npm run build      # static site in dist/
npx astro check    # type check
```

## Deploy

`.github/workflows/deploy.yml` builds and deploys on every push to `main`.
One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Adding a component

1. **Replica**: `src/replicas/<Name>.svelte`. It takes `values` (bindable) and `emit(signal, args)`, and marks its parts with `data-part="background"` and so on. Register it in `src/replicas/index.ts`, and add its per-style CSS to `src/replicas/qt-styles.css`.
2. **Page**: `src/content/components/<slug>.mdx`. The frontmatter declares the props (type, range, Qt default `qt`, `since`), the signals, the parts and an optional `body` template. The props panel and the snippets are generated from it. The MDX body is the lesson. Recipes live in `src/recipes/`.
3. The sidebar map is in `src/lib/catalog.ts`. Entries without a page show as "soon".

Snippet `body` templates support `{{prop}}` placeholders and line guards such as `?orientation=Vertical: width: 260`.

## Layout pages

Layout pages (`category: layouts`) use the **layout lab** (`src/layoutlab/`) instead of a replica: a tree of items you can add to, nest, reorder and select, with each child's `Layout.*` or `anchors.*` properties in the panel. The page's `lab:` frontmatter gives the starting tree:

```yaml
lab:
  kind: RowLayout
  props: { width: 460, height: 110 }
  children:
    - { kind: Rectangle, props: { implicitWidth: 50, "Layout.fillWidth": true } }
    - { kind: Button, props: { text: "OK" } }
```

`engine.ts` is a port of how Qt places items: QGridLayoutEngine's space sharing for the layouts, the positioners, and anchors. Control sizes follow the selected style, measured with Qt 6.12. To compare the engine with real Qt on random trees (needs a desktop Qt install and Node 23.6+):

```sh
QML_BIN=C:/Qt/6.12.1/mingw_64/bin/qml.exe node scripts/check-layout-engine.mjs 300 1
```

Props whose `since` is at or above `RECENT_SINCE` (`src/lib/version.ts`) get a version badge and a warning on the page.

## Graphics pages

Graphics pages (`category: graphics`, `replica: "graphics:<name>"`) use the **graphics playground** (`src/graphics/`): a 640 × 400 stage whose coordinates match the generated `main.qml` one to one, a row of real-world examples (presets), the props panel, the code (plus shader files), and an inspector with live readouts and events.

Each demo lives in `src/graphics/<name>/`:

- `demo.ts`: the presets and `code(values, preset)`, which writes the full `main.qml`. No browser APIs, so Node can import it.
- `Stage.svelte`: the browser preview. Shape draws the same path model with SVG, Canvas runs the exact `onPaint` code, ShaderEffect runs the same GLSL in WebGL 2, MultiEffect and ParticleSystem are close approximations.
- `index.ts`: registers it in `src/graphics/index.ts`.

To check every example against real Qt, write them out and open them with the `qml` tool:

```sh
node scripts/dump-graphics.mjs out/              # out/shape-curve.qml, …
C:/Qt/6.12.1/mingw_64/bin/qml.exe out/shape-curve.qml
```

ShaderEffect examples load `shaders/*.qsb`. The sources are in `src/graphics/shadereffect/shaders/`. After editing one, rebuild the `.qsb` files (the WebAssembly runner bundles them) and commit them:

```sh
QSB_BIN=C:/Qt/6.12.1/mingw_64/bin/qsb.exe node scripts/build-shaders.mjs
```
