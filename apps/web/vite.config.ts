import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2023',
    sourcemap: true,
    // three.js alone is ~190 kB gzipped and is already isolated in its own cached chunk.
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      output: {
        // Long-lived vendor chunks: application releases do not invalidate them.
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'astronomy', test: /node_modules[\\/]astronomy-engine[\\/]/ },
          ],
        },
      },
    },
  },
  // The geography worker is an ES module (it shares code-split chunks with the app).
  worker: { format: 'es' },
  server: {
    proxy: { '/v1': 'http://localhost:8787' },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
