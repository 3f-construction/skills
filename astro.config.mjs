import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://skills.3fconstruction.net',
  trailingSlash: 'always',
  output: 'static',
  compressHTML: true,
  build: {
    // Inline compact CSS directly into HTML to eliminate render-blocking stylesheet round trips
    inlineStylesheets: 'always',
  },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404'),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
