import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { defineConfig } from 'vite';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],

  // Build configuration
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: true,
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
        },
      },
    },
  },

  // Base path configuration for dual-mode routing
  // This ensures assets work correctly for both / and /full-soul routes
  base: '/',

  // Development server configuration
  server: {
    port: 3000,
    host: true,
    fs: {
      // Allow access to WASM files and bridge layer
      allow: ['..', '../..'],
    },
  },

  // Static file serving
  publicDir: 'public',

  // Path resolution
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@components': resolve(__dirname, './src/components'),
      '@hooks': resolve(__dirname, './src/hooks'),
      '@styles': resolve(__dirname, './src/styles'),
      '@utils': resolve(__dirname, './src/utils'),
      '@wasm-bridge': resolve(__dirname, '../wasm-bridge/src'),
      '@wasm-pkg': resolve(__dirname, '../wasm-bridge/pkg'),
    },
  },

  // Dependency optimization
  optimizeDeps: {
    include: ['react', 'react-dom', 'styled-components'],
  },

  // WASM support
  assetsInclude: ['**/*.wasm'],

  // Worker and WASM configuration
  worker: {
    format: 'es',
  },

  // Environment variables
  define: {
    __DEV__: JSON.stringify(process.env.NODE_ENV === 'development'),
  },
});
