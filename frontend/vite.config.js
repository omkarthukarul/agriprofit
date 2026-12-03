import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const agpProxyTarget =
  process.env.VITE_PROXY_TARGET || 'http://127.0.0.1:3000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: agpProxyTarget,
        changeOrigin: true,
        secure: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/agpTestSetup.js',
  },
});
