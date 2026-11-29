// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// GitHub Pages project site: https://labofam.github.io/portfolio-new/
export default defineConfig({
  site: 'https://labofam.github.io',
  base: '/portfolio-new',

  // Inline the (small) CSS so first paint has no render-blocking fetch.
  build: {
    inlineStylesheets: 'always'
  },

  vite: {
    plugins: [tailwindcss()]
  },

  // GitHub Pages serves static files; no Vercel adapter is needed.
  output: 'static'
});
