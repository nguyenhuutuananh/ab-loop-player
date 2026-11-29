import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Sinh icon PWA từ favicon.svg: `npm run generate-pwa-assets`
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: '#6d5dfc' } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: '#6d5dfc' } },
  },
  images: ['public/favicon.svg'],
})
