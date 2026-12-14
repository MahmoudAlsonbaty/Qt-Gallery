// @ts-check
import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import mdx from '@astrojs/mdx';

// Served from https://<user>.github.io/Qt-Gallery/ on GitHub Pages.
export default defineConfig({
  site: 'https://mahmoudalsonbaty.github.io',
  base: '/Qt-Gallery',
  trailingSlash: 'ignore',
  integrations: [svelte(), mdx()],
  markdown: {
    shikiConfig: { theme: 'vitesse-dark', wrap: false },
  },
});
