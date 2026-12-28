// Each preview gets its own worker, so Cancel can release a large job immediately.
export function runJob(sources, plan, signal, progress) {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted()
    const worker = new Worker(new URL('../workers/organise.worker.js', import.meta.url), { type: 'module' })
    function finish(error, result) {
      worker.terminate()
      signal.removeEventListener('abort', cancel)
      if (error) reject(error)
      else resolve(result)
    }
    const cancel = () => finish(signal.reason)
    signal.addEventListener('abort', cancel, { once: true })
    worker.onerror = worker.onmessageerror = () =>
      finish(new Error('The PDF worker stopped. Close other tabs or try a smaller job and retry.'))
    worker.onmessage = ({ data }) => {
      if (data.error) return finish(new Error(data.error))
      if (data.outputs) {
        try {
          const files = data.outputs.map(o => new File([o.bytes], o.name, { type: 'application/pdf' }))
          const zip = data.archive ? new File([data.archive], plan.zipName, { type: 'application/zip' }) : null
          finish(null, { files, zip })
        } catch {
          finish(new Error('There is not enough memory for the result. Try fewer pages.'))
        }
      } else progress(data.done, data.total)
    }
    try { worker.postMessage({ files: sources.map(source => source.file), plan }) }
    catch (err) { finish(err) }
  })
}
