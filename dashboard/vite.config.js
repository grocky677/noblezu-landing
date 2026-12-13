import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const repoRoot = fileURLToPath(new URL('..', import.meta.url))

export default defineConfig({
  base: '/dashboard/',
  plugins: [react()],
  server: {
    fs: {
      allow: [repoRoot],
    },
  },
  build: {
    outDir: '../dist/dashboard',
    emptyOutDir: true,
    sourcemap: false,
  },
  resolve: {
    alias: {
      '@intake': path.join(repoRoot, 'src/liveIntake.ts'),
    },
  },
})
