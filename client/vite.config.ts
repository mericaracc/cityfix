/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
  // MapLibre loads its drawing worker from a file next to its own module. Vite's
  // dependency pre-bundling moves the module and breaks that path in dev mode.
  optimizeDeps: { exclude: ['maplibre-gl'] },
  // MapLibre alone adds about 1.1 MB of JavaScript.
  build: { chunkSizeWarningLimit: 1200 },
  server: {
    port: 5180,
    strictPort: true,
    proxy: {
      '/api': 'http://localhost:4000',
      '/uploads': 'http://localhost:4000',
    },
  },
})
