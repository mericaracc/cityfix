import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // MapLibre loads its drawing worker from a file next to its own module. Vite's
  // dependency pre-bundling moves the module and breaks that path in dev mode.
  optimizeDeps: { exclude: ['maplibre-gl'] },
  server: {
    port: 5180,
    strictPort: true,
    proxy: {
      '/api': 'http://localhost:4000',
      '/uploads': 'http://localhost:4000',
    },
  },
})
