import {asset} from '../site/root.js'
// Tesseract executes recognition in its own browser worker. Every path is
// pinned to this site's local files, including the English and Hindi models.
export function recognitionOptions(opts) {
  return {pdfTextOnly:true, pdfTitle:'', user_defined_dpi:String(opts.dpi), tessedit_pageseg_mode:opts.layout}
}

export async function recognizer(opts,signal,progress) {
  const { default:Tesseract }=await import('tesseract.js')
  signal.throwIfAborted()
  const root=asset('ocr/')
  const problem='The local OCR engine could not start. Check that the full build is present and reload the page.'
  let fail, worker, stopped=false, caption=''
  const failure=new Promise((_,reject)=>{fail=reject})
  const close=()=>{
    if (signal.aborted) fail(signal.reason)
    stopped=true
    worker?.terminate().catch(()=>{})
    worker=null
    signal.removeEventListener('abort',close)
  }
  signal.addEventListener('abort',close,{once:true})
  const loading=Tesseract.createWorker(opts.language,1,{
    workerPath:root+'worker.min.js',corePath:root,langPath:root,
    cacheMethod:'none',workerBlobURL:false,
    errorHandler:()=>fail(new Error(caption?'Could not recognise this page. Try a lower resolution.':problem)),
    logger:({status,progress:value})=>{
      if (stopped) return
      if (caption && status==='recognizing text') progress(caption+' · '+Math.round(value*100)+'%')
      else if (!caption && status==='loading language traineddata') progress('Opening the local language model…')
    }
  }).then(instance=>{
    worker=instance
    if (stopped) {close();signal.throwIfAborted()}
  })
  try {await Promise.race([loading,failure])}
  catch {close();throw new Error(problem)}
  signal.throwIfAborted()
  worker.worker.addEventListener('error',()=>fail(new Error('The local OCR worker stopped. Try a smaller scan.')))
  return {
    close,
    async read(image,label) {
      caption=label
      progress(caption)
      const canvas=document.createElement('canvas')
      try {
        canvas.width=image.width
        canvas.height=image.height
        const ctx=canvas.getContext('2d')
        if (!ctx) throw new RangeError()
        ctx.putImageData(new ImageData(image.rgba,image.width,image.height),0,0)
        const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
        if (!png) throw new RangeError()
        signal.throwIfAborted()
        const request=worker.recognize(png,recognitionOptions(opts),{text:true,pdf:true})
        const {data}=await Promise.race([request,failure])
        return {text:data.text, pdf:data.pdf, confidence:data.confidence}
      } catch(error) {
        signal.throwIfAborted()
        if (error instanceof RangeError) throw error
        throw new Error('Could not read this scan. Check the document or try a lower resolution.')
      } finally {canvas.width=canvas.height=0}
    }
  }
}
