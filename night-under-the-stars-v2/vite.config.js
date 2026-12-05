import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three/examples')) {
            return 'three-postprocessing';
          }
          if (id.includes('node_modules/three')) {
            return 'three-core';
          }
        },
      },
    },
  },
  server: {
    port: 5190,
    open: false,
  },
});
