import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import pkg from './package.json' with { type: 'json' }

// base './' để deploy được lên GitHub/GitLab Pages ở bất kỳ đường dẫn con nào
export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [
    vue(),
    tailwindcss(),
    VitePWA({
      // Hỏi người dùng trước khi nạp bản mới, tránh reload giữa lúc đang luyện tập
      registerType: 'prompt',
      manifest: {
        id: './',
        name: 'AB Loop Player',
        short_name: 'AB Loop',
        description:
          'Practise listening and music with multiple A–B loops and pitch-preserving speed control. Runs entirely in your browser.',
        lang: 'en',
        start_url: './',
        scope: './',
        display: 'standalone',
        theme_color: '#6d5dfc',
        background_color: '#f6f7fb',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        // bundle có WASM của signalsmith-stretch nhúng sẵn nên lớn hơn mức mặc định 2 MB
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
      },
    }),
  ],
})
