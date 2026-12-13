import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id: string): string | undefined {
          if (!id.includes('/node_modules/')) return undefined;
          if (/\/(react|react-dom|scheduler)\//.test(id)) return 'react-vendor';
          return 'charts-vendor';
        },
      },
    },
  },
});
