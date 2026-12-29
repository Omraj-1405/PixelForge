import { ToolError, protect, checkLocked, unlock } from './password.js'
import { propertiesOf, marksOf, revise, sampleMarks } from './document.js'
import { readDocument } from '../edit/pdf.js'
import { redactionWriter } from './redaction.js'
import wasmUrl from '@arshad-shah/qpdf-wasm/qpdf.wasm?url'

const progress=message=>self.postMessage({message})
let writer

async function processFile({task,file,options={}}) {
  const bytes=new Uint8Array(await file.arrayBuffer())
  if (task==='check') { await checkLocked(bytes,wasmUrl);return true }
  if (task==='lock') return protect(bytes,options.password,options.confirmation,wasmUrl)
  if (task==='unlock') return unlock(bytes,options.password,wasmUrl)
  if (task==='example') return sampleMarks(bytes)
  if (task==='inspect') {
    const doc=await readDocument(bytes)
    return options.kind==='metadata'?propertiesOf(doc):marksOf(doc)
  }
  if (task==='erase' || task==='metadata') return revise(bytes,task,options,wasmUrl)
  throw new ToolError('Unknown operation.')
}

self.onmessage=async ({data})=>{
  try {
    let output
    if (data.task==='start') {
      writer=await redactionWriter(data.count,data.boxes)
      self.postMessage({next:1})
      return
    } else if (data.task==='page') {
      writer.append(data)
      if (data.number<data.count) {
        self.postMessage({next:data.number+1})
        return
      }
      progress('Writing an image-only PDF…')
      output=await writer.finish(progress)
    } else output=await processFile(data)
    self.postMessage({output},output instanceof Uint8Array ? [output.buffer] : [])
  } catch(error) {
    // Do not forward diagnostics, command options or file content.
    const memory=error.name==='RangeError' || /memory|allocation|array buffer/i.test(error.message)
    let text='The PDF could not be processed. It may be damaged or unsupported. Choose a fresh, unlocked copy.'
    if (memory) text='The browser ran low on memory. Try a smaller PDF, a lower resolution or another device.'
    else if (error instanceof ToolError) text=error.message
    else if (/XFA/.test(error.message)) text='This document uses XFA forms. Use a standard PDF to avoid losing form data.'
    else if (/encrypt|password/i.test(error.message)) text='This file is protected. Choose a copy opened with the correct password.'
    self.postMessage({error:text})
  }
}
