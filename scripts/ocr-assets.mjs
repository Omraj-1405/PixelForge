import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Only copy model data and worker code. Vite serves the same files in development.
// Tesseract picks a compatible core for this computer on the first OCR job.
const directory = fileURLToPath(new URL('../node_modules/', import.meta.url))
export const ocrFiles = {
  'worker.min.js': 'tesseract.js/dist/worker.min.js',
  ...Object.fromEntries(['', '-simd', '-relaxedsimd'].map(type => {
    const file = 'tesseract-core' + type + '-lstm.wasm.js'
    return [file, 'tesseract.js-core/' + file]
  })),
  ...Object.fromEntries(['eng', 'hin'].map(code => {
    const file = code + '.traineddata.gz'
    return [file, '@tesseract.js-data/' + code + '/4.0.0_best_int/' + file]
  }))
}

export function localOCR() {
  return {
    name: 'pixelforge-local-ocr',
    configureServer(server) {
      server.middlewares.use('/ocr', (request, response, next) => {
        const key = request.url.split('?')[0].slice(1)
        if (!Object.hasOwn(ocrFiles, key) || !['GET', 'HEAD'].includes(request.method)) return next()
        response.setHeader('Content-Type', key.endsWith('.js') ? 'text/javascript' : 'application/octet-stream')
        response.end(readFileSync(directory + ocrFiles[key]))
      })
    },
    generateBundle() {
      for (const [name, file] of Object.entries(ocrFiles)) {
        this.emitFile({ type: 'asset', fileName: 'ocr/' + name, source: readFileSync(directory + file) })
      }
    }
  }
}
