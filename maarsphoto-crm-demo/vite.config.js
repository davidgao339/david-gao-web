import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const isPages = mode === 'pages';
  return {
    base: isPages ? '/demo/maars/' : '/',
    plugins: [react(), tailwindcss()],
    build: isPages
      ? {
          outDir: '../demo/maars',
          emptyOutDir: true,
        }
      : undefined,
    server: {
      port: 5173,
      proxy: {
        '/api': 'http://localhost:3001',
      },
    },
  };
});
