import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react()],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      },
      build: {
        chunkSizeWarningLimit: 900,
        rollupOptions: {
          output: {
            // Split large vendors into cacheable chunks so the app shell stays small
            // and recharts / the Gemini SDK only load when actually needed.
            manualChunks: {
              'react-vendor': ['react', 'react-dom'],
              genai: ['@google/genai'],
              recharts: ['recharts'],
              firebase: ['firebase/app', 'firebase/firestore', 'firebase/auth', 'firebase/analytics'],
            },
          },
        },
      }
    };
});
