import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import viteCompression from 'vite-plugin-compression'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    viteCompression({ algorithm: 'brotliCompress' }),
    viteCompression({ algorithm: 'gzip' }),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: false,
      workbox: {
        globPatterns: ['**/*.{js,css,ico,png,svg,webp,woff2}'],
        globIgnores: ['**/registerSW.js'],
        navigateFallback: null,
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        runtimeCaching: [
          {
            urlPattern: ({ request, url }) => {
              if (request.mode !== 'navigate') return false;
              const p = url.pathname;
              if (p.startsWith('/api/')) return false;
              if (p === '/robots.txt' || p === '/sitemap.xml') return false;
              if (/^\/google[a-z0-9]+\.html$/i.test(p)) return false;
              return true;
            },
            handler: 'NetworkFirst',
            options: {
              cacheName: 'html-navigation',
              networkTimeoutSeconds: 3,
              cacheableResponse: {
                statuses: [200],
              },
              expiration: {
                maxEntries: 5,
                maxAgeSeconds: 24 * 60 * 60,
              },
            },
          },
        ],
      },
    })
  ],
  server: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    },
  },
  build: {
    // Enable code splitting with manual chunking
    rollupOptions: {
      output: {
        manualChunks: {
          // Vendor chunk: stable deps that rarely change (good for caching)
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-ui': ['lucide-react'],
          'vendor-i18n': ['i18next', 'react-i18next', 'i18next-browser-languagedetector'],
          'vendor-auth': ['@react-oauth/google', 'axios'],
          'vendor-misc': ['react-hot-toast', 'react-helmet-async'],
        },
      },
    },
    // Increase chunk size warning threshold (we're intentionally splitting)
    chunkSizeWarningLimit: 600,
    // Enable source map for production debugging (disable if bundle size is a concern)
    sourcemap: false,
    // Minify with esbuild (default, fastest)
    minify: 'esbuild',
    // Target modern browsers (reduces polyfill weight)
    target: 'es2020',
  },
  // Pre-bundle heavy deps for fast dev-server cold starts
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom', 'axios', 'lucide-react'],
  },
})
