export function job(data, signal, progress = () => {}) {
  signal.throwIfAborted()
  return new Promise((resolve,reject) => {
    const worker = new Worker(new URL('./edit.worker.js',import.meta.url),{ type:'module' })
    const stop = () => finish(signal.reason)
    function finish(error, result) {
      worker.terminate()
      signal.removeEventListener('abort',stop)
      if (error) reject(error)
      else resolve(result)
    }
    signal.addEventListener('abort',stop,{ once:true })
    worker.onerror = event => {
      event.preventDefault()
      finish(new Error('The local editor stopped. Check the local server, reload and try a smaller document.'))
    }
    worker.onmessage = ({data}) => {
      if (data.message) progress(data.message)
      else finish(data.error ? new Error(data.error) : null,data.output)
    }
    try { worker.postMessage(data) }
    catch (error) { finish(error) }
  })
}
