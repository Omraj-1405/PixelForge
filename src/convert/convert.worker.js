// Each job owns its worker. Terminating the worker cancels the job and frees
// the PDF engine and its private in-memory file system.
const progress = message => self.postMessage({ message })

self.onmessage = async ({ data }) => {
  try {
    const { task, files, options } = data
    if (task === 'compress') {
      progress('Optimising PDF structure and images…')
      const [{ compressPDF }, wasm] = await Promise.all([
        import('./compress.js'), import('@arshad-shah/qpdf-wasm/qpdf.wasm?url')
      ])
      const bytes = new Uint8Array(await files[0].arrayBuffer())
      const output = await compressPDF(bytes, options.level, wasm.default)
      self.postMessage({ output }, output ? [output.buffer] : [])
    } else if (task === 'photo') {
      const { makePDF } = await import('./write.js')
      const output = await makePDF(files, options, progress)
      self.postMessage({ output }, [output.buffer])
    } else if (task === 'zip') {
      const { imageArchive } = await import('./write.js')
      self.postMessage({ output: await imageArchive(files, progress) })
    } else throw new Error('Unknown conversion.')
  } catch (error) {
    const memory = error.name === 'RangeError' || /memory|allocation|array buffer/i.test(error.message)
    const engine = error.code === 'WASM_ERROR' || /import|fetch/i.test(error.message)
    const reason = memory ? 'This job needs more browser memory. Try fewer pages, a lower resolution or a smaller file.' :
      engine ? 'The local conversion engine could not start. Reload in a current browser and check that the local server is running.' :
      error.message || 'Conversion failed. Check your files and try again.'
    self.postMessage({ error: reason })
  }
}
