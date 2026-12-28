import { defineConfig } from 'vite'

// Bundle the shared scene, fonts and sprite sheets for the image function.
// Only the native canvas module needs to be resolved at runtime.
export default defineConfig({
  publicDir: false,
  resolve: { conditions: ['valley-renderer', 'module'] },
  build: {
    target: 'node22',
    outDir: 'output/renderer',
    lib: { entry: 'server/render.ts', formats: ['es'], fileName: () => 'valley.mjs' },
    rolldownOptions: { external: ['@napi-rs/canvas'] },
  },
})
