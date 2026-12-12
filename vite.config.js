import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { fileViewerRenderers } from '@file-viewer/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  // `copyAssets` phát Worker/WASM/font của @file-viewer (xem mục xem trước tài liệu buổi học).
  plugins: [tailwindcss(), react(), fileViewerRenderers({ copyAssets: true })],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    clearScreen: true,
    port: 5173,
    // Proxy /api/* va /chat (WebSocket) sang BE de FE/BE cung origin khi dev
    // (tranh CORS). Production nen deploy reverse proxy (nginx) giong pattern.
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET || 'http://localhost:3000',
        changeOrigin: true,
      },
      '/chat': {
        target: process.env.VITE_API_PROXY_TARGET || 'http://localhost:3000',
        ws: true,
        changeOrigin: true,
      },
    },
  },
})
