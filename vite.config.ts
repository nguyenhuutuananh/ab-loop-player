import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// base './' để deploy được lên GitHub/GitLab Pages ở bất kỳ đường dẫn con nào
export default defineConfig({
  base: './',
  plugins: [vue(), tailwindcss()],
})
