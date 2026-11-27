import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    proxy: {
      '/api': {
        // Port 8000 is often taken by another local Laravel project, so this one uses 8001.
        // Run the backend with `php artisan serve --port=8001`, or set API_PROXY_TARGET to change it.
        target: process.env.API_PROXY_TARGET || 'http://localhost:8001',
        changeOrigin: true,
      }
    }
  }
})
