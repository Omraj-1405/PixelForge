import { friendlyError } from '../lib/pdf.js'

// Render one visible page at a time. Both the selection surface and this
// export use the full PDF.js viewport with the page's intrinsic rotation.
async function readPixels(doc,number,dpi,signal) {
  const page=await doc.getPage(number)
  const canvas=document.createElement('canvas')
  const base=page.getViewport({scale:1})
  const viewport=page.getViewport({scale:dpi/72})
  const width=Math.ceil(viewport.width),height=Math.ceil(viewport.height)
  let render
  const cancel=()=>render?.cancel()
  try {
    signal.throwIfAborted()
    canvas.width=width
    canvas.height=height
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    if (!ctx || !width || !height || canvas.width!==width || canvas.height!==height) throw new RangeError()
    render=page.render({canvas,viewport,background:'white',
      transform:[width/viewport.width,0,0,height/viewport.height,0,0]})
    signal.addEventListener('abort',cancel,{once:true})
    await render.promise
    signal.throwIfAborted()
    const rgba=ctx.getImageData(0,0,width,height).data
    if (!rgba.length || rgba[3]!==255) throw new RangeError()
    return {width,height,pageWidth:base.width,pageHeight:base.height,rgba}
  } finally {
    signal.removeEventListener('abort',cancel)
    canvas.width=canvas.height=0
    page.cleanup()
  }
}

// The worker is disposable. This also clears its in-memory filesystem.
function work(request,signal,progress=()=>{},source) {
  signal.throwIfAborted()
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./security.worker.js',import.meta.url),{type:'module'})
    let done=false
    function finish(error,result) {
      if (done) return
      done=true
      worker.terminate()
      signal.removeEventListener('abort',stop)
      if (error) reject(error)
      else resolve(result)
    }
    const stop=()=>finish(signal.reason)
    signal.addEventListener('abort',stop,{once:true})
    worker.onerror=e=>{
      e.preventDefault()
      finish(new Error('The local PDF worker stopped. Reload the app or try a smaller file.'))
    }
    worker.onmessage=async ({data})=>{
      if (data.error) return finish(new Error(data.error))
      if (data.message) return progress(data.message)
      if (!data.next) return finish(null,data.output)
      try {
        const number=data.next
        progress('Preparing page '+number+' of '+source.info.count+'…')
        const page=await readPixels(source.info.doc,number,source.dpi,signal)
        signal.throwIfAborted()
        worker.postMessage({task:'page',number,count:source.info.count,...page},[page.rgba.buffer])
      } catch(error) {
        if (!signal.aborted) finish(new Error(friendlyError(error,'Could not render page '+data.next+'. Try a lower resolution or a smaller file.')))
      }
    }
    try { worker.postMessage(request) }
    catch { finish(new Error('Unable to start this local task. Reload and try again.')) }
  })
}

export const securityJob=(task,file,options,signal)=>work({task,file,options},signal)
export const redact=(info,boxes,dpi,signal,progress)=>work({task:'start',count:info.count,boxes},signal,progress,{info,dpi})
