import { friendlyError } from '../lib/pdf.js'
import { readPixels } from '../lib/readPixels.js'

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
