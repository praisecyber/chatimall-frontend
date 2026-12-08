import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // During development the app calls relative /api + /socket.io paths that Vite proxies,
  // which keeps requests same-origin and avoids browser CORS. Point the proxy at
  // VITE_API_URL (e.g. the hosted backend) or fall back to a local server on :4000.
  const env = loadEnv(mode, process.cwd(), '');
  const proxyTarget = env.VITE_API_URL?.trim() || 'http://localhost:4000';

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      proxy: {
        '/api': { target: proxyTarget, changeOrigin: true },
        '/socket.io': { target: proxyTarget, ws: true, changeOrigin: true },
      },
    },
    optimizeDeps: {
      exclude: ['lucide-react'],
    },
  };
});
