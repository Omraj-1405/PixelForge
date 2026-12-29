import { sampleForm, readDocument, inspect, editPDF } from './pdf.js'

// A worker owns one job. Cancelling terminates it without altering the original.
self.onmessage = async ({ data }) => {
  try {
    const { file, task, page, layers } = data
    if (task === 'sample') {
      const output = await sampleForm()
      self.postMessage({ output },[output.buffer])
      return
    }
    const bytes = new Uint8Array(await file.arrayBuffer())
    if (task === 'inspect') {
      const doc = await readDocument(bytes)
      self.postMessage({ output:inspect(doc,page) })
    } else if (task === 'edit') {
      const output = await editPDF(bytes,layers,message=>self.postMessage({ message }))
      self.postMessage({ output },[output.buffer])
    } else throw new Error('Unknown PDF task.')
  } catch (error) {
    let text = error.message || ''
    if (/encrypt|password/i.test(text)) text = 'This PDF is locked. Open a legitimately unlocked copy.'
    else if (/memory|array buffer|allocation/i.test(text) || error.name === 'RangeError') {
      text = 'The browser ran low on memory. Close other tabs or use a smaller PDF or image.'
    } else if (/WinAnsi|cannot encode/i.test(text)) text = 'This font cannot display some characters. Try Western European text.'
    else if (!/^(This |A |An |Add |Choose |Check |Use |The |Select |Enter |Draw |Invalid |Page |Start |Keep |Unknown )/.test(text)) {
      text = 'Could not edit this PDF. It may be damaged or use unsupported fonts, images or forms. Try a fresh copy.'
    }
    self.postMessage({ error:text })
  }
}
