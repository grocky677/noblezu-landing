import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const dashboardDir = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  base: '/dashboard/',
  plugins: [react()],
  server: {
    fs: {
      allow: [path.resolve(dashboardDir, '..')],
    },
  },
  build: {
    outDir: '../dist/dashboard',
    emptyOutDir: true,
    sourcemap: false,
  },
})
