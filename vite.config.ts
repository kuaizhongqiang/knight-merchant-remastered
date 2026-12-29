import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { runtimeAssetsPlugin } from './tools/select-runtime-assets.mjs';

export default defineConfig({
  base: './',
  plugins: [react(), runtimeAssetsPlugin({ mode: 'development' })],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: true,
  },
});
