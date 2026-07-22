import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base is relative so the static bundle works under GitHub Pages sub-paths
// and inside a WordPress iframe without absolute-path assumptions.
export default defineConfig({
  base: './',
  plugins: [react()],
});
