import { readPixels } from '../lib/readPixels.js'
import { friendlyError } from '../lib/pdf.js'
import { fileStem } from '../convert/helpers.js'
import { plan } from './settings.js'
import { recognizer } from './ocr.js'

const makePDF=({name,bytes})=>new File([bytes],name,{type:'application/pdf'})

function job(request,sources,list,signal,progress) {
  signal.throwIfAborted()
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./special.worker.js',import.meta.url),{type:'module'})
    let finished=false, engine
    function done(err,result) {
      if (finished) return
      finished=true
      worker.terminate()
      engine?.close()
      signal.removeEventListener('abort',stop)
      if (err) reject(err)
      else resolve(result)
    }
    const stop=()=>done(signal.reason)
    signal.addEventListener('abort',stop,{once:true})
    worker.onerror=e=>{
      e.preventDefault()
      done(new Error('The local PDF worker stopped. Try a smaller batch or lower resolution.'))
    }
    worker.onmessage=async ({data})=>{
      if (data.error) return done(new Error(data.error))
      if (data.result) return done(null,data.result)
      if (data.progress) return progress(data.progress)
      const {opts,kind}=request
      const {number,index,region}=list[data.index]
      const position=(data.index+1)+' of '+list.length
      try {
        if (kind==='ocr' && !engine) {
          progress('Starting OCR on this device…')
          engine=await recognizer(opts,signal,progress)
        }
        signal.throwIfAborted()
        progress((kind==='crop'?'Cropping label ':'Rendering page ')+position+'…')
        const image=await readPixels(sources[index].doc,number,opts.dpi,signal,region)
        signal.throwIfAborted()
        const ocr=engine ? await engine.read(image,'Reading page '+position) : null
        signal.throwIfAborted()
        const transfers=[image.rgba.buffer]
        if (ocr?.pdf?.buffer) transfers.push(ocr.pdf.buffer)
        worker.postMessage({task:'page',number,image,ocr},transfers)
      } catch(err) {
        done(new Error(friendlyError(err,kind==='ocr' && err.message?.includes('local OCR') ? err.message :
          'Could not process page '+number+'. Try a fresh PDF, a lower resolution or fewer pages.')))
      }
    }
    try {worker.postMessage(request)} catch(err) {done(err)}
  })
}

export async function examples(signal) {
  const output=await job({task:'sample'},[],[],signal,()=>{})
  return output.files.map(makePDF)
}

export async function exportPDF(kind,sources,opts,signal,progress) {
  const list=plan(kind,sources,opts)
  if(kind==='crop'&&opts.sort&&opts.sort!=='File order'){
    const {sortLabels}=await import('../suite/labels')
    await sortLabels(list,sources,opts.sort,signal,progress)
  }
  const out=await job({task:'start',kind,opts,total:list.length},sources,list,signal,progress)
  if (out.empty) throw new Error('No readable text found. Try another language, higher resolution or a clearer upright scan.')
  const stem=fileStem(sources[0].name)
  const name={crop:'shipping-labels',scan:stem+'-scanned',ocr:stem+'-searchable'}[kind]
  const files=out.files.map(f=>makePDF({...f,name:f.name||name+'.pdf'}))
  const zip=out.zip && new File([out.zip],name+'.zip',{type:'application/zip'})
  const readings=out.readings||[]
  const text=readings.length ? new File([readings.map(p=>p.text).join('\n\f\n')],stem+'-ocr.txt',{type:'text/plain;charset=utf-8'}) : null
  return {files,zip,readings,text,total:list.length}
}
