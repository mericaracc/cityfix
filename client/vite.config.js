import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
  },
  // MapLibre loads its drawing worker from a file next to its own module. Vite's
  // dependency pre-bundling moves the module and breaks that path in dev mode.
  optimizeDeps: { exclude: ['maplibre-gl'] },
  // The map file is ~1.1 MB because MapLibre itself is that size. It is loaded
  // only on pages with a map (React.lazy), so the warning limit is raised for it.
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
