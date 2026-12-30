// A tiny local file server for the included build. No install or upload route.
import http from 'node:http'
import {pageFor} from './src/site/pages.js'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const base = fileURLToPath(new URL('./dist/', import.meta.url))
const port = Number(process.argv[2] || 4173)
const host = '127.0.0.1'
const address = 'http://' + host + ':' + port
const mime = {
  '.bin':'application/octet-stream', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript',
  '.data':'application/octet-stream','.tflite':'application/octet-stream','.binarypb':'application/octet-stream',
  '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png',
  '.json': 'application/json', '.onnx': 'application/octet-stream',
  '.gz': 'application/octet-stream', '.wasm': 'application/wasm', '.pdf': 'application/pdf', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8'
}

const server = http.createServer(async (req, res) => {
  if (req.headers.host !== host + ':' + port) return res.writeHead(403).end()
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end()
  try {
    const path = new URL(req.url, address).pathname
    const route = pageFor(path)
    const name = path==='/preview' || route?.path==='/' ? 'index.html'
      : route ? route.path.slice(1)+'.html' : path.slice(1)
    if (!/^((?:assets|portrait|tools|hi|ocr|runtime|organise|edit|security|convert|special|translate|models\/hi-en(?:\/onnx)?)\/)?[\w.-]+$/.test(name) || !mime[extname(name)]) {
      return res.writeHead(404).end()
    }
    const file = await readFile(join(base, name))
    res.writeHead(200, {
      'Content-Type': mime[extname(name)],
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Cache-Control': name.startsWith('assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      'Content-Security-Policy': [
        "default-src 'self'", "script-src 'self' 'wasm-unsafe-eval'", "style-src 'self' 'unsafe-inline'",
        "media-src 'self' blob:", "img-src 'self' data: blob:", "worker-src 'self' blob:", "font-src 'self' data: blob:",
        "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'"
      ].join('; ')
    })
    res.end(req.method === 'GET' ? file : undefined)
  } catch {
    res.writeHead(404).end('Missing build file. Try npm ci and npm run build.')
  }
})

server.on('error', error => {
  console.error(error.code === 'EADDRINUSE'
    ? 'Port in use. Try node serve.mjs ' + (port + 1) : error.message)
  process.exitCode = 1
})
server.listen(port, host, async () => {
  const response = await fetch(address)
  console.log('PixelForge at ' + address + '/ (HTTP ' + response.status + '). Stop with Ctrl+C.')
  await response.text()
})
