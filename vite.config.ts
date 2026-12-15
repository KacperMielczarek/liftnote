import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'

export default defineConfig({
  // GitHub Pages serwuje stronę pod adresem /liftnote/
  base: '/liftnote/',
  plugins: [
    react(),
    tailwindcss(),
    // PWA: manifest (instalacja na telefonie) + service worker (offline)
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Liftnote – dziennik treningowy',
        short_name: 'Liftnote',
        description: 'Szybki dziennik treningowy na telefon. Działa offline.',
        lang: 'pl',
        start_url: '/liftnote/',
        scope: '/liftnote/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0b0b0f',
        theme_color: '#0b0b0f',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
