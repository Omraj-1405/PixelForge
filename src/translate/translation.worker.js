import {modelCache} from './parts.js'
import { hasHindi, translateText } from './language.js'
import { englishPDF, scanPDF } from './output.js'

const progress=message=>self.postMessage({message})

async function loadEngine(base) {
  progress('Opening the Hindi to English model on this device…')
  const root=new URL(base)
  if (root.origin!==self.location.origin) throw new Error('Open PixelForge from its local server.')
  const runtime=new URL('runtime/',root).href
  // Use the complete browser bundle. These static assets come from the same
  // origin as the app. The model path never contains any document text.
  const {env,pipeline}=await import(/* @vite-ignore */ runtime+'transformers.min.js')
  env.allowRemoteModels=false
  env.allowLocalModels=true
  env.localModelPath=new URL('models/',root).href
  env.useBrowserCache=false
  if(import.meta.env.PROD){
    env.useCustomCache=true
    env.customCache=modelCache(new URL('models/hi-en/',root))
  }
  const wasm=env.backends.onnx.wasm
  wasm.wasmPaths=runtime
  wasm.numThreads=1
  wasm.proxy=false
  return pipeline('translation','hi-en',{device:'wasm',dtype:'q8',local_files_only:true})
}

async function translate(rows,base) {
  let engine
  const results=[]
  try {
    if (rows.some(row=>hasHindi(row.source))) {
      try {engine=await loadEngine(base)}
      catch {
        throw new Error('Could not open the local translation model. Check that the full ZIP was extracted and use a recent browser with WebAssembly SIMD. Close other tabs if memory is low.')
      }
    }
    for (const row of rows) {
      const english=await translateText(row.source,engine,(done,total)=>{
        progress('Translating page '+row.number+' · Part '+done+' of '+total)
      })
      results.push({...row,english,basedOn:row.source,edited:false})
    }
    return results
  } finally {
    await engine?.dispose()
  }
}

self.onmessage=async ({data})=>{
  try {
    if (data.kind==='translate') {
      self.postMessage({value:await translate(data.rows,data.base)})
    } else {
      const value=data.kind==='sample'?await scanPDF(data.images):await englishPDF(data.rows)
      self.postMessage({value},[value.buffer])
    }
  } catch(error) {
    const message=error?.message || ''
    const known=/^(Could not open the local|Source page |Split the long|A line produced|Review each)/
    self.postMessage({error:known.test(message)?message:
      'Processing stopped. Try fewer pages, check the text and close other tabs to free memory.'})
  }
}
