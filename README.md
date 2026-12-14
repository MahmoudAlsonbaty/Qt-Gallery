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

Props whose `since` is at or above `RECENT_SINCE` (`src/lib/version.ts`) get a version badge and a warning on the page.
