import { defineConfig } from 'tsup';

// Bundles the API into dist/server.js. The workspace's shared package is inlined
// (it ships TypeScript source); real npm dependencies stay external.
export default defineConfig({
  entry: ['src/server.ts'],
  format: ['esm'],
  target: 'node20',
  platform: 'node',
  outDir: 'dist',
  clean: true,
  sourcemap: true,
  noExternal: ['@orderhub/shared'],
});
