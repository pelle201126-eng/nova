import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Relativ bas gör att samma bygge fungerar på GitHub Pages (/nova/), i en undermapp och lokalt.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: { chunkSizeWarningLimit: 700 },
  test: { environment: 'node', setupFiles: ['fake-indexeddb/auto'], env: { TZ: 'Europe/Stockholm' } },
})
