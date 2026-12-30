import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // MECHFORGE is published as a GitHub Pages project site:
  // https://code-glitch8.github.io/MECHFORGE/
  // Vite must prefix built JS/CSS asset URLs with the repository path.
  base: '/MECHFORGE/',
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8080',
      '/ws': {
        target: 'ws://localhost:8080',
        ws: true
      }
    }
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
});
