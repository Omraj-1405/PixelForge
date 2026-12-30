import {siteRoot} from '../site/root'
import { pageText } from '../convert/helpers'
import { readPixels } from '../lib/readPixels'
import { recognizer } from '../special/ocr'
import { needsOCR, sourceFor } from './language'

// Terminating the dedicated worker also releases its large translation model.
export function job(data,signal,progress) {
  signal.throwIfAborted()
  const worker=new Worker(new URL('./translation.worker.js',import.meta.url),{type:'module'})
  return new Promise((resolve,reject)=>{
    const abort=()=>finish(reject,signal.reason)
    function finish(callback,value) {
      signal.removeEventListener('abort',abort)
      worker.terminate()
      callback(value)
    }
    signal.addEventListener('abort',abort,{once:true})
    worker.onmessage=({data})=>{
      if (data.message) progress(data.message)
      else if (data.error) finish(reject,new Error(data.error))
      else finish(resolve,data.value)
    }
    worker.onerror=worker.onmessageerror=()=>finish(reject,new Error('The translation tool stopped. Reopen the complete build and try fewer pages.'))
    try {
      worker.postMessage({...data,base:siteRoot.href})
    } catch(error) {finish(reject,error)}
  })
}

export async function extract(doc,numbers,mode,signal,progress) {
  const pages=[]
  let reader
  try {
    for (const number of numbers) {
      signal.throwIfAborted()
      progress('Reading page '+number+' · '+(pages.length+1)+' of '+numbers.length)
      let text='',scan
      if (mode!=='scan') {
        const page=await doc.getPage(number)
        try {
          const content=await page.getTextContent()
          text=pageText(content.items)
        } catch {
          if (mode==='text') throw new Error('Cannot read the text on page '+number+'. Try Hindi OCR.')
        } finally {page.cleanup()}
      }
      signal.throwIfAborted()
      if (needsOCR(text,mode)) {
        const dpi=216
        const image=await readPixels(doc,number,dpi,signal)
        reader??=await recognizer({language:'hin+eng',layout:'3',dpi},signal,progress)
        scan=await reader.read(image,'Hindi OCR · Page '+number)
      }
      pages.push({number,...sourceFor(text,scan,mode)})
    }
    return pages
  } finally {reader?.close()}
}

export async function practice(signal,progress) {
  const font='48px "Noto Sans Devanagari"'
  const loaded=await document.fonts.load(font,'हिंदी')
  if (!loaded.length) throw new Error('The Hindi sample font could not load. Check the local build.')
  const images=[]
  const canvas=document.createElement('canvas')
  canvas.width=1440
  canvas.height=930
  const ctx=canvas.getContext('2d')
  if (!ctx) throw new RangeError()
  for (const lines of [['भारत एक सुन्दर देश है।','नई दिल्ली भारत की राजधानी है।'],
                       ['यह एक किताब है।','हम आज घर जा रहे हैं।']]) {
    signal.throwIfAborted()
    ctx.fillStyle='white'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.fillStyle='#19233d'
    ctx.font=font
    lines.forEach((line,i)=>ctx.fillText(line,135,380+i*94))
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
    if (!blob) throw new RangeError()
    images.push(new Uint8Array(await blob.arrayBuffer()))
  }
  canvas.width=canvas.height=0
  const bytes=await job({kind:'sample',images},signal,progress)
  return new File([bytes],'Hindi-sample.pdf',{type:'application/pdf'})
}
