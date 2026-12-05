import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// During development the Express API runs on port 4000; the proxy lets the
// client call "/api/..." and "/uploads/..." without CORS or hard-coded hosts.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5180,
    proxy: {
      '/api': 'http://localhost:4000',
      '/uploads': 'http://localhost:4000',
    },
  },
});
