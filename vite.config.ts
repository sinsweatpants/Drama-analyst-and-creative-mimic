import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      plugins: [react()],
      // لم يعد هناك حاجة لتعريف متغيرات Gemini هنا، يتم استخدام import.meta.env مباشرة في كائن api المركزي
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
          '@core': path.resolve(__dirname, 'core'),
          '@agents': path.resolve(__dirname, 'agents'),
          '@orchestration': path.resolve(__dirname, 'orchestration'),
          '@ui': path.resolve(__dirname, 'ui'),
          '@services': path.resolve(__dirname, 'services'),
        }
      },
      build: {
        rollupOptions: {
          output: {
            manualChunks: (id) => {
              // Vendor libraries
              if (id.includes('node_modules')) {
                if (id.includes('react') || id.includes('react-dom')) {
                  return 'vendor';
                }
                if (id.includes('@google/generative-ai')) {
                  return 'gemini';
                }
                if (id.includes('mammoth')) {
                  return 'mammoth';
                }
                if (id.includes('react-dropzone')) {
                  return 'dropzone';
                }
                if (id.includes('@sentry')) {
                  return 'sentry';
                }
                return 'vendor';
              }
              
              // Application code
              if (id.includes('/ui/')) {
                return 'ui';
              }
              if (id.includes('/services/')) {
                return 'services';
              }
              if (id.includes('/orchestration/')) {
                return 'orchestration';
              }
              if (id.includes('/core/')) {
                return 'core';
              }
              if (id.includes('/agents/')) {
                return 'agents';
              }
            }
          }
        },
        chunkSizeWarningLimit: 300,
        target: 'es2022',
        minify: 'terser',
        terserOptions: {
          compress: {
            drop_console: true,
            drop_debugger: true
          }
        }
      }
    };
});
