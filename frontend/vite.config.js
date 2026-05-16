import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const apiPort = process.env.BAZAAR_API_PORT ?? '48291';
const webPort = Number(process.env.PORT ?? process.env.BAZAAR_WEB_PORT ?? 7843);
const usePolling =
  process.env.CHOKIDAR_USEPOLLING === 'true' ||
  process.env.WATCHPACK_POLLING === 'true';

const proxyTarget =
  process.env.VITE_PROXY_TARGET ?? `http://localhost:${apiPort}`;

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: webPort,
    strictPort: true,
    watch: usePolling
      ? {
          usePolling: true,
          interval: 300,
        }
      : undefined,
    hmr: {
      host: 'localhost',
      port: webPort,
      clientPort: webPort,
    },
    proxy: {
      '/api': {
        target: proxyTarget,
        changeOrigin: true,
      },
    },
  },
});
