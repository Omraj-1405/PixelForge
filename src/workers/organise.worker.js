import { writeDocuments, bundleOutputs } from '../lib/writePdf.js'

self.onmessage = async event => {
  try {
    const { files, plan } = event.data
    const outputs = await writeDocuments(files, plan, (done, total) => {
      if (done === total || done % Math.ceil(total / 100) === 0) self.postMessage({ done, total })
    })
    const archive = outputs.length > 1 ? bundleOutputs(outputs) : null
    const buffers = outputs.map(output => output.bytes.buffer)
    if (archive) buffers.push(archive.buffer)
    self.postMessage({ outputs, archive }, buffers)
  } catch (err) {
    const message = String(err?.message || '')
    let error = 'The PDF could not be copied. It may be damaged or use unsupported features. Try a fresh copy.'
    if (/encrypted|password/i.test(message)) error = 'A PDF is protected. Choose an unlocked copy to organise pages.'
    if (err?.name === 'RangeError' || /allocation|out of memory|array buffer|typed array|too large/i.test(message)) {
      error = 'This job needs more memory than the browser has available. Try fewer files or smaller groups.'
    }
    if (['NotFoundError', 'NotReadableError'].includes(err?.name)) error = 'Choose the original file again. It may have moved.'
    self.postMessage({ error })
  }
}
