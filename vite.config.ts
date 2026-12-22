// pwa-kit: shell/vite.config.ts v15
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { VitePWA } from 'vite-plugin-pwa'
import { buildNumber, pwaOptions } from './shared/build/pwa-build'

// Seams: MAJOR, the manifest, includeAssets.
const MAJOR = 1

export default defineConfig({
  define: {
    __BUILD__: JSON.stringify(buildNumber(MAJOR)),
  },
  resolve: {
    alias: { $shared: fileURLToPath(new URL('./shared', import.meta.url)) },
  },
  server: { proxy: { '/api': 'http://localhost:8787' } },
  plugins: [
    svelte(),
    VitePWA(
      pwaOptions({
        includeAssets: ['icons/*.png'],
        // The push half of the service worker (pwa-kit push/): imported, not
        // precached, so a change to it rides the update flow.
        workbox: { importScripts: ['/push-sw.js'], globIgnores: ['**/node_modules/**/*', '**/reset.html', '**/push-sw.js'] },
        manifest: {
          name: 'Mundo',
          short_name: 'Mundo',
          description: 'Learn a language by talking it through with a tutor.',
          lang: 'en',
          dir: 'ltr',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          // Back from OpenRouter's sign-in: load in the open app window.
          launch_handler: { client_mode: ['navigate-existing', 'auto'] },
          orientation: 'any',
          background_color: '#14181c',
          // Never leave it out: without it Chrome installs a badged shortcut,
          // not the app (reference/shell.md -> Manifest).
          theme_color: '#14181c',
          icons: [
            { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
      })
    ),
  ],
})
