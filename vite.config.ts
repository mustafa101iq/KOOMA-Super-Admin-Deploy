import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The browser calls the same-origin /api path; Vite forwards only during local development.
  // Owner App and Admin must ultimately target the SAME backend/database environment.
  server: {
    port: 5173,
    strictPort: true,
    watch: { ignored: ['**/.vs/**'] },
    proxy: { '/api': { target: process.env.KOOMA_DEV_API_TARGET || 'http://localhost:8000', changeOrigin: true } },
  },
});
