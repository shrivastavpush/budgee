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

// Preload the main text font so the first paint uses it (no late font swap).
const preloadFonts = () => ({
  name: 'preload-fonts',
  transformIndexHtml: {
    order: 'post',
    handler: (_html, ctx) =>
      Object.keys(ctx.bundle ?? {})
        .filter((f) =>
          /(inter|bricolage-grotesque)-latin-wght-normal.*\.woff2$/.test(f)
        )
        .map((f) => ({
          tag: 'link',
          attrs: {
            rel: 'preload',
            as: 'font',
            type: 'font/woff2',
            href: `/${f}`,
            crossorigin: '',
          },
          injectTo: 'head',
        })),
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    preloadFonts(),
    VitePWA({
      // We register the SW ourselves (src/shared/pwa) so we can show an
      // "update available" prompt instead of silently swapping versions.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon/*.png', 'favicon/favicon.ico'],
      manifest: {
        id: '/',
        name: 'Budgee',
        short_name: 'Budgee',
        description:
          'Track income and expenses, and see where your money goes.',
        lang: 'en-IN',
        start_url: '/dashboard',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        categories: ['finance', 'productivity'],
        // Opening a link or shortcut reuses the installed window (Chromium).
        launch_handler: { client_mode: 'navigate-existing' },
        theme_color: '#000000',
        background_color: '#000000',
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
        // Share text from another app (an SMS, a payment receipt) to Budgee: opens the
        // add form with the note and any "Rs 250" amount filled in (Android / Chromium).
        share_target: {
          action: '/dashboard',
          method: 'GET',
          params: { title: 'title', text: 'text' },
        },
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
            label:
              'Budgee dashboard with totals, budgets and monthly summaries',
          },
          {
            src: '/screenshots/desktop.png',
            sizes: '1280x720',
            type: 'image/png',
            form_factor: 'wide',
            label: 'Budgee desktop dashboard with totals and budget progress',
          },
        ],
      },
      workbox: {
        // App shell only. Never cache API responses (private financial data).
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        globPatterns: ['**/*.{js,css,html,png,webp,ico,svg,woff2}'],
        globIgnores: ['screenshots/**', 'splash/**'],
        cleanupOutdatedCaches: true,
        // Shows reminder notifications (public/push-sw.js).
        importScripts: ['/push-sw.js'],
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
        // Stable vendor chunks: they change rarely, so returning visitors keep them
        // cached across app releases, and the browser downloads them in parallel.
        codeSplitting: {
          groups: [
            {
              name: 'react',
              test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              priority: 30,
            },
            {
              name: 'router',
              test: /node_modules[\\/](react-router|react-router-dom)[\\/]/,
              priority: 25,
            },
            {
              name: 'radix',
              test: /node_modules[\\/](@radix-ui|radix-ui|@floating-ui|react-remove-scroll|aria-hidden)[\\/]/,
              priority: 20,
            },
            {
              name: 'toast',
              test: /node_modules[\\/](sonner)[\\/]/,
              priority: 15,
            },
          ],
        },
      },
    },
  },
})
