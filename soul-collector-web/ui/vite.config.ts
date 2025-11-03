import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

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
          wasm: ['soul-collector-wasm-bridge']
        }
      }
    }
  },

  // Development server configuration
  server: {
    port: 3000,
    host: true,
    fs: {
      // Allow access to WASM files and bridge layer
      allow: ['..', '../..']
    }
  },

  // Path resolution
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@components': resolve(__dirname, './src/components'),
      '@hooks': resolve(__dirname, './src/hooks'),
      '@styles': resolve(__dirname, './src/styles'),
      '@utils': resolve(__dirname, './src/utils'),
      '@wasm-bridge': resolve(__dirname, '../wasm-bridge/src')
    }
  },

  // Dependency optimization
  optimizeDeps: {
    include: ['react', 'react-dom', 'styled-components'],
    exclude: ['soul-collector-wasm-bridge']
  },

  // WASM support
  assetsInclude: ['**/*.wasm'],
  
  // Environment variables
  define: {
    __DEV__: JSON.stringify(process.env.NODE_ENV === 'development')
  }
})