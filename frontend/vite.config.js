import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// Same-origin API in dev/preview, mirroring the Vercel rewrite in production.
const apiProxy = {
  '/api': {
    target: process.env.VITE_DEV_API_TARGET || 'http://localhost:8000',
    changeOrigin: false,
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // We register the SW ourselves (src/shared/pwa) so we can show an
      // "update available" prompt instead of silently swapping versions.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon/*.png', 'favicon/favicon.ico'],
      manifest: {
        id: '/',
        name: 'Budgee - Personal Budget Manager',
        short_name: 'Budgee',
        description:
          'Track income and expenses, and see where your money goes.',
        lang: 'en-IN',
        start_url: '/dashboard',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        categories: ['finance', 'productivity'],
        theme_color: '#f5f7f5',
        background_color: '#f5f7f5',
        icons: [
          {
            src: '/favicon/android-chrome-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/favicon/android-chrome-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            // Logo inset to the safe zone so launchers can crop it to any shape.
            src: '/favicon/maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        // Long-press the home-screen icon for these (Android / desktop).
        shortcuts: [
          {
            name: 'Add expense',
            url: '/dashboard?add=expense',
            icons: [
              { src: '/favicon/android-chrome-192x192.png', sizes: '192x192' },
            ],
          },
          {
            name: 'Add income',
            url: '/dashboard?add=income',
            icons: [
              { src: '/favicon/android-chrome-192x192.png', sizes: '192x192' },
            ],
          },
          { name: 'Income', url: '/income' },
          { name: 'Expenses', url: '/expense' },
        ],
        screenshots: [
          {
            src: '/screenshots/mobile.png',
            sizes: '540x960',
            type: 'image/png',
            form_factor: 'narrow',
            label: 'Overview with balance, spending and recent activity',
          },
          {
            src: '/screenshots/desktop.png',
            sizes: '1280x720',
            type: 'image/png',
            form_factor: 'wide',
            label: 'Budgee dashboard on desktop',
          },
        ],
      },
      workbox: {
        // App shell only. Never cache API responses (private financial data).
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        globPatterns: ['**/*.{js,css,html,png,webp,ico,svg,woff2}'],
        globIgnores: ['screenshots/**', 'assets/emoji-picker-*.js'],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // The emoji picker (~330 kB) is only needed when someone opens it,
            // so it is cached on first use instead of at install time.
            urlPattern: /\/assets\/emoji-picker-.*\.js$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'emoji-picker',
              expiration: { maxEntries: 2 },
            },
          },
        ],
      },
    }),
  ],
  base: '/',
  server: { proxy: apiProxy },
  preview: { proxy: apiProxy },
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
  build: {
    outDir: 'dist',
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'emoji-picker', test: /emoji-picker-react/ }],
        },
      },
    },
  },
})
