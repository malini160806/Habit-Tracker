import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // 'autoUpdate' silently skip-waits and reloads the page the instant a new
      // service worker activates — including mid-session, mid-request. That reload
      // wipes all in-memory auth/sync module state (access token, the refresh
      // mutex) and can race the single-use rotating refresh-token cookie: if the
      // reload's own /auth/refresh call gets cut off client-side after the server
      // already rotated the token, the new cookie's Set-Cookie response is lost and
      // the session is permanently locked out (confirmed via a Playwright trace —
      // three reloads in ~3s each fired an independent refresh, racing the chain).
      // 'prompt' leaves an updated worker waiting until the app explicitly applies
      // it, so an update never force-reloads an in-progress session.
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Life OS 2027',
        short_name: 'Life OS',
        description: 'A gamified personal productivity planner with a living habit garden.',
        theme_color: '#100F1C',
        background_color: '#100F1C',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallbackDenylist: [/^\/docs/],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    sourcemap: false,
    chunkSizeWarningLimit: 900,
  },
})
