import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  base: mode === 'github-pages' ? '/molecule-makers/' : './',
  build: { rolldownOptions: { input: ['index.html', 'PRODUCT_BRIEF.html'] } },
}));
