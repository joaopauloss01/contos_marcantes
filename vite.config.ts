import { defineConfig } from 'vite';
import { pwaPlugin } from './scripts/pwa-plugin.mjs';

export default defineConfig({
  base: '/',
  plugins: [pwaPlugin()],
  server: {
    port: 5173,
    strictPort: false,
  },
  build: {
    target: 'es2022',
    sourcemap: false,
  },
});
