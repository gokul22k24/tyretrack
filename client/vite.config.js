import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// During development the React app runs on 5173 and proxies /api to Express on 4000.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
});
