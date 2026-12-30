import {readFileSync,readdirSync} from 'node:fs'
function portraits(){
 const folder='node_modules/@mediapipe/selfie_segmentation/'
 const files=readdirSync(folder).filter(n=>/^selfie_segmentation.*\.(js|data|wasm|binarypb|tflite)$/.test(n))
 return {name:'local-portrait',buildStart(){
   for(const name of files)this.emitFile({type:'asset',fileName:'portrait/'+name,source:readFileSync(folder+name)})
 },configureServer(server){
   server.middlewares.use('/portrait',(req,res,next)=>{
    const name=req.url.slice(1).split('?')[0]
    if(!files.includes(name))return next()
    res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript':name.endsWith('.wasm')?'application/wasm':'application/octet-stream')
    res.end(readFileSync(folder+name))
   })
 }}
}
import { defineConfig } from 'vite'
import { localOCR } from './scripts/ocr-assets.mjs'
import tailwindcss from '@tailwindcss/vite'

// Relative paths let the built app work in a subfolder too.
export default defineConfig({
  base: './',
  plugins: [tailwindcss(), localOCR(), portraits()],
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
