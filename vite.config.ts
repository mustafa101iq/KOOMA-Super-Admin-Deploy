import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  // KOOMA_* stays in the Node development server, never in the browser bundle.
  const env = loadEnv(mode, process.cwd(), 'KOOMA_');
  const configuredTarget = process.env.KOOMA_DEV_API_TARGET || env.KOOMA_DEV_API_TARGET || 'http://localhost:8000';
  let target: URL;
  try { target = new URL(configuredTarget); }
  catch { throw new Error('KOOMA_DEV_API_TARGET must be an absolute http(s) origin.'); }
  if (!['http:', 'https:'].includes(target.protocol) || target.username || target.password || target.pathname !== '/' || target.search || target.hash) {
    throw new Error('KOOMA_DEV_API_TARGET must contain only the http(s) origin, without credentials, /api, query or fragment.');
  }
  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      strictPort: true,
      watch: { ignored: ['**/.vs/**'] },
      // Preserve /api/v1/platform/... unchanged for login AND auth/me.
      proxy: {
      // SignalR hubs live at {origin}/hubs/... (not under /api); WebSockets must be proxied too.
      '/hubs': { target: target.origin, changeOrigin: true, ws: true },
      '/api': {
        target: target.origin,
        changeOrigin: true,
        configure(proxy) {
          proxy.on('error', (_error, _req, res) => {
            if ('writeHead' in res && !res.headersSent && !res.writableEnded) {
              res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
              res.end(JSON.stringify({ success: false, error: {
                code: 'development_proxy_unreachable',
                message: 'تعذر اتصال Vite Proxy بالـBackend. تحققي من KOOMA_DEV_API_TARGET في .env.local ومن تشغيل الخادم وصلاحية HTTPS، ثم أعيدي تشغيل Vite.',
              } }));
            }
          });
        },
      } },
    },
  };
});
