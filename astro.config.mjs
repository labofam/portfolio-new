// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import vercel from '@astrojs/vercel';

// Absolute URLs (og:image, canonical) come from the Vercel production
// domain at build time; undefined locally, where Astro.url stands in.
const prodUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;

// https://astro.build/config
export default defineConfig({
  site: prodUrl ? `https://${prodUrl}` : undefined,

  // Inline the (small) CSS so first paint has no render-blocking fetch.
  build: {
    inlineStylesheets: 'always'
  },

  vite: {
    plugins: [tailwindcss()]
  },

  adapter: vercel()
});
