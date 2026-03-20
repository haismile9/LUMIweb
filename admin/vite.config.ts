import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;

          if (id.includes('react') || id.includes('scheduler')) {
            return 'react-vendor';
          }

          if (id.includes('antd') || id.includes('@ant-design') || id.includes('rc-')) {
            return 'antd-vendor';
          }

          if (id.includes('recharts') || id.includes('d3-')) {
            return 'chart-vendor';
          }

          if (id.includes('@reduxjs') || id.includes('redux') || id.includes('immer')) {
            return 'state-vendor';
          }

          if (id.includes('dayjs') || id.includes('date-fns')) {
            return 'date-vendor';
          }

          if (id.includes('lucide-react') || id.includes('@ant-design/icons')) {
            return 'icon-vendor';
          }

          return 'vendor';
        },
      },
    },
  },
  server: {
    port: 3001,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5002',
        changeOrigin: true,
      },
    },
  },
});
