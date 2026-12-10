import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages serves the site at /english-from-scratch/
const BASE = '/english-from-scratch/'
const LIGHT_BG = '#f4f1ea' // --bg in src/styles/tokens.css (light)
const DARK_BG = '#1a1917' // --bg in dark mode

/** iOS does not read icons or colours from the web manifest: add the Apple tags to index.html. */
function appleHomeScreenTags() {
  return {
    name: 'efs-apple-home-screen',
    transformIndexHtml() {
      return [
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: `${BASE}apple-touch-icon.png` }, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'apple-mobile-web-app-capable', content: 'yes' }, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'mobile-web-app-capable', content: 'yes' }, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'apple-mobile-web-app-title', content: 'EfS' }, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'apple-mobile-web-app-status-bar-style', content: 'default' }, injectTo: 'head' },
        {
          tag: 'meta',
          attrs: { name: 'theme-color', media: '(prefers-color-scheme: light)', content: LIGHT_BG },
          injectTo: 'head',
        },
        {
          tag: 'meta',
          attrs: { name: 'theme-color', media: '(prefers-color-scheme: dark)', content: DARK_BG },
          injectTo: 'head',
        },
      ]
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: BASE,
  build: {
    rolldownOptions: {
      output: {
        // Libraries change rarely: keep them in their own long-cached chunk, apart from app code + content.
        // Content JSON is split by stage (M4b): one bundle would pass the 2 MiB a file the service
        // worker precaches (workbox maximumFileSizeToCacheInBytes), and an S3 edit then leaves the
        // cached S0–S2 chunks alone.
        codeSplitting: {
          groups: [
            { name: 'vendor', test: /node_modules[\\/]/, priority: 10 },
            { name: 'content-s3', test: /[\\/]content[\\/](s3[\\/]|tests[\\/](s3|quiz-s3))/, priority: 5 },
            { name: 'content-s2', test: /[\\/]content[\\/](s2[\\/]|tests[\\/]s2)/, priority: 5 },
            { name: 'content', test: /[\\/]content[\\/]/, priority: 1 },
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    appleHomeScreenTags(),
    VitePWA({
      registerType: 'autoUpdate',
      // The service worker is registered in src/main.jsx (virtual:pwa-register, immediate).
      injectRegister: false,
      // public/ icons are already matched by globPatterns below: don't list them twice.
      includeManifestIcons: false,
      manifest: {
        id: BASE,
        name: 'English from Scratch',
        short_name: 'EfS',
        description: '从零开始学英语：发音、拼读、听辨与间隔复习',
        lang: 'zh-CN',
        dir: 'ltr',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        background_color: LIGHT_BG,
        theme_color: LIGHT_BG,
        categories: ['education'],
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'pwa-icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
      workbox: {
        // App shell. Content JSON is bundled into the JS. Audio is not precached here: the precache
        // route can't answer <audio>'s byte-range requests. src/lib/audioCache.js fills efs-audio
        // with full files instead, and the route below slices ranges from them.
        globPatterns: ['**/*.{js,css,html,svg,png,json}'], // the plugin adds manifest.webmanifest itself
        globIgnores: ['audio/**'],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/\/audio\//],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            // Recordings and pre-generated speech under public/audio/: immutable, so cache first.
            // Ranged requests that miss go to the network (206, not cached); full copies come from
            // warmAudioCache(), so keep cacheName in sync with AUDIO_CACHE there.
            urlPattern: /\/audio\/.+\.(?:mp3|m4a|aac|ogg|opus|wav|webm)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'efs-audio',
              expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
              // Safari asks for byte ranges when playing audio: answer them from the cached file.
              rangeRequests: true,
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'efs-google-fonts-css',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'efs-google-fonts',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
})
