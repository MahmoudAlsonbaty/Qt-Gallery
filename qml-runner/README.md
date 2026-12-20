# QML runner (Qt for WebAssembly)

A small Qt 6 Quick app compiled to WebAssembly. It renders QML source that a web
page hands it at runtime, so a Qt Gallery page can show the **real** Qt version of
a snippet next to its web replica. Pages load it only when someone clicks
"Run real QML", because the download is large (about 25–40 MB).

It is a **single-threaded** build (`wasm_singlethread`), so it needs no
`SharedArrayBuffer` and no COOP/COEP headers. Plain GitHub Pages can host it.

Available QML modules: `QtQuick`, `QtQuick.Controls` (the Basic, Material,
Universal and Fusion styles), `QtQuick.Layouts`, `QtQuick.Shapes`,
`QtQuick.Effects`, `QtQuick.Particles`, `QtQuick.Dialogs`, `QtQuick.Window`, `QtQml`, `QtQml.Models`.

It also bundles the ShaderEffect page's compiled shaders (`shaders/*.qsb`) at
`qrc:/snippet/shaders/`, so a snippet can use `fragmentShader: "shaders/ripple.frag.qsb"`.
Rebuild them with `node scripts/build-shaders.mjs` after editing a shader in
`src/graphics/shadereffect/shaders/`.

## Files

| File | What it is |
| --- | --- |
| `main.cpp` | Host app plus the JS bridge (`setQml`, `setStyle`, log forwarding) |
| `Main.qml` | Default snippet shown until the page calls `setQml` |
| `Imports.qml` | Never shown. It lists every module snippets may import, so the static build links them in (see "Adding a module") |
| `CMakeLists.txt` | Build definition. The target is `qmlrunner` |

Build output (what the site serves): `qmlrunner.html`, `qmlrunner.js`,
`qmlrunner.wasm` and `qtloader.js`. CI also adds `qtlogo.svg` and `QT_VERSION`.

## JavaScript API

`qtLoad()` resolves to the module instance, which has:

| Call | Effect |
| --- | --- |
| `instance.setQml(source)` | Replace the root component with `source` (a QML document as a string). |
| `instance.setStyle(name)` | `"Basic"`, `"Material"`, `"Universal"` or `"Fusion"` (case-insensitive). The current snippet reloads in that style. |
| `instance.currentStyle()` | The style in use. |

Calls are queued onto Qt's event loop. A `setStyle` followed by a `setQml` in the
same tick causes a single reload.

When a `window.qmlRunner` object exists, the runner calls these optional hooks on it:

| Hook | When |
| --- | --- |
| `onLog(level, message)` | Every `console.log/info/warn/error` from QML, every QML warning (binding errors, type errors, …) and every load error. `level` is `"log"`, `"info"`, `"warning"`, `"error"` or `"fatal"`. Qt's own messages, such as font warnings, also arrive here. |
| `onStatus(status, detail)` | `"ready"` once at startup (detail: the style), `"loaded"` after each successful load (detail: the style), `"error"` when a snippet fails to load (detail: the error lines). |

Error locations read `qrc:/snippet/Snippet.qml:LINE:COL`, and the line numbers
match the source that was passed in.

### Root object and sizing

- An **Item** root (e.g. `Pane`, `Rectangle`, `ColumnLayout`) is placed in the
  runner's window. If it has no size of its own it fills the container.
  Otherwise (for example a bare `Button`) it is centered.
- A **Window / ApplicationWindow** root is shown in its place, filling the container.

### How styles work

Qt locks the Controls style for the whole process the first time anything
imports `QtQuick.Controls`. Creating a new QML engine doesn't reset it (this was
tested). So:

- the style the runner starts with (default `Basic`, or `--style <name>`)
  becomes Qt's global style;
- `setStyle()` switches styles at runtime by rewriting the snippet's
  `import QtQuick.Controls` line to the style's own module, e.g.
  `import QtQuick.Controls.Material` (same line, so line numbers don't change).
  Every style module provides the full set of controls, and attached properties
  like `Material.accent` work as usual.

The rewrite covers everything a typical snippet uses. A few things read Qt's
global style instead, notably the built-in `QtQuick.Dialogs` dialogs. Where
those must match, start the runner in that style:
`qtLoad({ arguments: ['--style', 'Material'], ... })`.

## Embedding in a page

Copy the four build files to one folder of the site, e.g. `public/runner/`, then:

```html
<div id="qml-screen" style="width: 640px; height: 420px"></div>

<script src="/runner/qtloader.js"></script>
<script src="/runner/qmlrunner.js"></script>
<script type="module">
  window.qmlRunner = {
    onLog: (level, message) => console.log(`[qml:${level}]`, message),
    onStatus: (status, detail) => console.log(`[qml status] ${status}`, detail),
  };

  const instance = await qtLoad({
    // Where qmlrunner.wasm lives. Under GitHub Pages, include the repo base
    // path, e.g. import.meta.env.BASE_URL + 'runner/' in Astro.
    locateFile: (file) => '/runner/' + file,
    // Optional: the style Qt starts in (see "How styles work").
    arguments: ['--style', 'Material'],
    qt: {
      containerElements: [document.getElementById('qml-screen')],
      entryFunction: window.qmlrunner_entry, // defined by qmlrunner.js
    },
  });

  instance.setQml(`
    import QtQuick
    import QtQuick.Controls

    Pane {
      Button {
        anchors.centerIn: parent
        text: "Hello from real Qt"
        onClicked: console.log("clicked")
      }
    }
  `);

  // later:
  instance.setStyle('Fusion');
</script>
```

Notes:

- Load it lazily (e.g. inject the two `<script>` tags on the button click). The
  `.wasm` is the bulk of the download and is cached by the browser afterwards.
- `qmlrunner.html` in the build output is a standalone test page and handy for
  a quick check. The site doesn't need it.
- The container element must have a size. The Qt window fills it and follows
  its resizes.
- The JS hooks are read on every call, so `window.qmlRunner` can be set or
  replaced at any time.

## Building locally

You need **the same Emscripten version Qt was built with**: check
[Qt for WebAssembly → Supported Emscripten versions](https://doc.qt.io/qt-6/wasm.html)
for your Qt release. You can also read it from an installed wasm Qt:
`grep QT_EMCC_VERSION <qt>/wasm_singlethread/include/QtCore/qconfig.h`. Qt 6.12.1
uses emsdk **5.0.5**.

```bash
pip install aqtinstall
# wasm Qt plus the matching desktop Qt (provides the host tools: moc, qmlcachegen, ...)
aqt install-qt all_os wasm 6.12.1 wasm_singlethread --autodesktop --outputdir ~/Qt

git clone https://github.com/emscripten-core/emsdk.git ~/emsdk
~/emsdk/emsdk install 5.0.5
~/emsdk/emsdk activate 5.0.5
source ~/emsdk/emsdk_env.sh

~/Qt/6.12.1/wasm_singlethread/bin/qt-cmake -S qml-runner -B build-wasm -G Ninja \
    -DCMAKE_BUILD_TYPE=MinSizeRel -DQT_HOST_PATH=$HOME/Qt/6.12.1/gcc_64
cmake --build build-wasm

# Serve and open http://localhost:8000/qmlrunner.html
python3 -m http.server -d build-wasm 8000
```

On Windows use `emsdk.bat`, `emsdk_env.bat` and `qt-cmake.bat`, and point
`QT_HOST_PATH` at your desktop kit (e.g. `C:/Qt/6.12.1/mingw_64`).

### Desktop build (for debugging)

The same sources build against any desktop Qt 6 kit. Logs go to stderr:

```bash
cmake -S qml-runner -B build-desktop -G Ninja -DCMAKE_PREFIX_PATH=<qt>/gcc_64
cmake --build build-desktop
./build-desktop/qmlrunner --style Material path/to/snippet.qml
```

## CI

`.github/workflows/runner.yml` builds this and uploads the `qml-runner` artifact.
On `main` it runs as part of `deploy.yml`, which copies the artifact into
`public/runner/` before building the site. It also runs on pull requests that
touch `qml-runner/`. It:

1. picks the newest Qt 6 release that has a `wasm_singlethread` build (or the
   `qt_version` input),
2. restores the build from the Actions cache. The key is the Qt version plus
   `hashFiles('qml-runner/**')`, so an unchanged runner isn't rebuilt,
3. on a cache miss, installs Qt with `aqtinstall` (`--autodesktop` adds the host
   Qt), reads the Emscripten version from that Qt's `qconfig.h`, installs that
   emsdk and builds.

Other workflows can call it with `uses: ./.github/workflows/runner.yml`, then
`actions/download-artifact` with `name: qml-runner` (see the comment at the
top of the workflow).

## Adding a module

The wasm build is static, so a QML module exists at runtime only if it was
linked in. To add one, e.g. `QtQuick.Particles`:

1. add `import QtQuick.Particles` to `Imports.qml`,
2. add `QuickParticles` to `find_package(Qt6 ...)` and `target_link_libraries`
   in `CMakeLists.txt` (and, for add-on modules not in `qtdeclarative`, the
   `-m <module>` flag to the `aqt install-qt` call in the workflow).
