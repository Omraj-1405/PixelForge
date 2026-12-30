import {parts} from '../src/translate/parts.js'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, mkdirSync, writeFileSync, copyFileSync } from 'node:fs'
import { modelFiles, runtimeFiles, revision } from './translation-files.mjs'

const home = new URL('../public/models/hi-en/', import.meta.url)
const runtime = new URL('../public/runtime/', import.meta.url)
const source = new URL('../node_modules/@huggingface/transformers/dist/', import.meta.url)
const digest = bytes => createHash('sha256').update(bytes).digest('hex')
mkdirSync(new URL('onnx/',home), {recursive:true})
mkdirSync(runtime, {recursive:true})
for (const file of runtimeFiles) copyFileSync(new URL(file,source),new URL(file,runtime))

for (const [file,expected] of Object.entries(modelFiles)) {
  const destination = new URL(file,home)
  const included = new URL('../dist/models/hi-en/'+file,import.meta.url)
  if (existsSync(destination)) {
    if (digest(readFileSync(destination)) !== expected) {
      throw new Error('Integrity check failed for '+file+'. Move that file out of public/models/hi-en and run npm run models again.')
    }
    continue
  }
  // An extracted release can also rebuild from its verified model without a download.
  let bytes
  if (existsSync(included)) bytes = readFileSync(included)
  else if (parts(file).every(name=>existsSync(new URL('../dist/models/hi-en/'+name,import.meta.url)))) {
    bytes=Buffer.concat(parts(file).map(name=>readFileSync(new URL('../dist/models/hi-en/'+name,import.meta.url))))
  } else {
    console.log('Downloading the public OPUS-MT resource '+file)
    const url = 'https://huggingface.co/Xenova/opus-mt-hi-en/resolve/'+revision+'/'+file
    const response = await fetch(url,{signal:AbortSignal.timeout(300000)})
    if (!response.ok) throw new Error('Could not download '+file+' (HTTP '+response.status+'). Check the connection and run npm run models again.')
    bytes = new Uint8Array(await response.arrayBuffer())
  }
  if (digest(bytes) !== expected) throw new Error('Integrity check failed. No file saved for '+file)
  writeFileSync(destination,bytes,{flag:'wx'})
}
console.log('Local OPUS-MT model, tokenizer and browser runtime ready.')
