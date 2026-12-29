import { defineConfig } from 'vite'
import { localOCR } from './scripts/ocr-assets.mjs'
import tailwindcss from '@tailwindcss/vite'

// Relative paths let the built app work in a subfolder too.
export default defineConfig({
  base: './',
  plugins: [tailwindcss(), localOCR()],
  worker: { format: 'es' },
  build: {
    target: 'esnext',
    chunkSizeWarningLimit: 720,
    rolldownOptions: {
      onwarn(warning, report) {
        // This whole app runs on the client. Server/client boundaries don't apply here.
        if (warning.code === 'MODULE_LEVEL_DIRECTIVE' &&
          warning.message.includes('use client') &&
          /node_modules[/\\](framer-motion|react-router)([/\\]|-dom)/.test(warning.message)) return
        report(warning)
      }
    }
  },
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' }
})
