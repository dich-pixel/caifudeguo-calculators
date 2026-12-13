import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { stamp } from './scripts/asset-version.mjs'

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    modulePreload: { polyfill: false },
    assetsInlineLimit: 0,
    target: 'es2020',
    rollupOptions: {
      output: {
        entryFileNames: 'assets/app.js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
  plugins: [
    {
      name: 'stamp-asset-version',
      closeBundle() {
        stamp(fileURLToPath(new URL('./dist', import.meta.url)))
      },
    },
  ],
  server: { port: 4179, strictPort: true },
  preview: { port: 4179, strictPort: true },
})
