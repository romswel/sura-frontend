import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// In dev, /api goes to the local API (sura-backend `npm run dev`, port 8787).
// In production, functions/api/[[path]].ts forwards /api to the Worker.
const api = process.env.SURA_API ?? 'http://127.0.0.1:8787'

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true, proxy: { '/api': { target: api, changeOrigin: false } } },
  preview: { port: 4173, proxy: { '/api': { target: api, changeOrigin: false } } },
  build: { target: 'es2022', sourcemap: false },
})
