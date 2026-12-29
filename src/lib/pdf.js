// Keep the document in this tab. PDF.js uses a local worker for the heavy work.
export const damaged = 'This PDF looks damaged or incomplete. Save a fresh copy and try again.'
export const locked = 'This PDF is locked. Use Unlock with the correct password.'
export const oneFile = 'Choose one PDF at a time for this viewer.'
export const outOfMemory = 'This PDF is too large or complex for the available browser memory. Close other tabs or try a smaller copy.'
export const unreadable = 'The browser could not read this file. Check that it is still on your device and choose it again.'
const CHUNK = 512 * 1024

export function formatSize(bytes) {
  if (bytes < 1024) return bytes + (bytes === 1 ? ' byte' : ' bytes')
  if (bytes < 1024 ** 2) return (bytes / 1024).toFixed(1) + ' KB'
  if (bytes < 1024 ** 3) return (bytes / 1024 ** 2).toFixed(2) + ' MB'
  return (bytes / 1024 ** 3).toFixed(2) + ' GB'
}

export function friendlyError(error, fallback = damaged) {
  if (error?.name === 'PasswordException') return locked
  if (error?.name === 'RangeError' || /out of memory|allocation failed|array buffer|invalid typed array|file too large/i.test(error?.message)) {
    return outOfMemory
  }
  if (['NotReadableError', 'NotFoundError', 'SecurityError'].includes(error?.name)) return unreadable
  if (/worker.*(?:failed|error)|failed to fetch dynamically imported/i.test(error?.message)) {
    return 'The PDF reader could not start. Reload this page in an up-to-date browser.'
  }
  return fallback
}

export async function checkFile(file) {
  if (!file) throw new Error(oneFile)
  if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') {
    throw new Error('Choose a PDF file with a .pdf extension.')
  }
  if (file.size === 0) throw new Error('This PDF is empty. Choose a file with pages.')

  // Inspect small slices before opening the file. There is no size cut-off.
  const decode = bytes => new TextDecoder('latin1').decode(bytes)
  const header = decode(await file.slice(0, 1024).arrayBuffer())
  if (!/%PDF-\d\.\d/.test(header)) throw new Error('This file has no PDF header. Choose a genuine PDF.')
  const end = decode(await file.slice(-65536).arrayBuffer())
  if (!/startxref\s+\d+\s+%%EOF/.test(end)) throw new Error(damaged)
}

// Small files can be read at once. For larger files PDF.js requests sections
// from the local File object, never from a network URL.
async function localSource(file, pdfjs, signal, fail) {
  const first = new Uint8Array(await file.slice(0, CHUNK).arrayBuffer())
  signal.throwIfAborted()
  if (file.size <= CHUNK) return { data: first }

  class FileRanges extends pdfjs.PDFDataRangeTransport {
    stopped = false

    async requestDataRange(begin, end) {
      try {
        const bytes = new Uint8Array(await file.slice(begin, end).arrayBuffer())
        if (!this.stopped && !signal.aborted) this.onDataRange(begin, bytes)
      } catch (error) {
        if (!this.stopped && !signal.aborted) fail(error)
      }
    }

    abort() { this.stopped = true }
  }

  return {
    range: new FileRanges(file.size, first, true),
    rangeChunkSize: CHUNK, disableStream: true, disableAutoFetch: true
  }
}

export async function openFirstPage(file, pdfjs, signal, password) {
  signal.throwIfAborted()
  let task, closing, readFailure
  const close = () => {
    signal.removeEventListener('abort', cancel)
    return (closing ??= Promise.resolve(task?.destroy()))
  }
  const cancel = () => { close().catch(() => {}) }
  try {
    const source = await localSource(file, pdfjs, signal, error => {
      readFailure = error
      cancel()
    })
    signal.throwIfAborted()
    task = pdfjs.getDocument({
      ...source, password, stopAtErrors: true, isEvalSupported: false,
      useSystemFonts: true, useWasm: false, enableXfa: false
    })
    signal.addEventListener('abort', cancel, { once: true })
    const doc = await task.promise
    if (doc.numPages < 1) throw new Error(damaged)
    const page = await doc.getPage(1)
    signal.throwIfAborted()
    return { doc, count: doc.numPages, page, close }
  } catch (error) {
    await close().catch(() => {})
    signal.throwIfAborted()
    throw new Error(friendlyError(readFailure || error, readFailure ? unreadable : damaged))
  }
}

// Fit the bitmap to the screen. Limit raster density for huge page geometries,
// without limiting the file size, number of pages or ability to download it.
export function pageDimensions(page, width, pixelRatio) {
  const natural = page.getViewport({ scale: 1 })
  const proportion = natural.height / natural.width
  if (!Number.isFinite(proportion) || proportion <= 0) throw new Error(damaged)
  const target = Math.min(width * pixelRatio, 8192, 8192 / proportion, Math.sqrt(12e6 / proportion))
  const view = page.getViewport({ scale: target / natural.width })
  if (![view.width, view.height].every(x => Number.isFinite(x) && x > 0)) throw new Error(damaged)
  return view
}

export async function paintPage(page, canvas, width, signal, ratio = window.devicePixelRatio || 1) {
  signal.throwIfAborted()
  const viewport = pageDimensions(page, width, ratio)
  canvas.width = Math.ceil(viewport.width)
  canvas.height = Math.ceil(viewport.height)
  const task = page.render({ canvas, viewport, background: 'white' })
  const stop = () => task.cancel()
  signal.addEventListener('abort', stop, { once: true })
  try {
    await task.promise
    signal.throwIfAborted()
  } finally {
    signal.removeEventListener('abort', stop)
  }
}

async function loadReader() {
  try {
    // Vite bundles these three files. Only load them after a PDF is selected.
    const [pdfjs, worker, renderer] = await Promise.all([
      import('pdfjs-dist/build/pdf.mjs'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
      import('pdfjs-dist/build/pdf.renderer.min.mjs?url')
    ])
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default
    pdfjs.GlobalWorkerOptions.rendererSrc = renderer.default
    return pdfjs
  } catch {
    throw new Error('Could not load the PDF reader. Reload with a current browser and check the local server.')
  }
}

export async function previewFile(file, signal, password) {
  await checkFile(file)
  signal.throwIfAborted()
  const pdfjs = await loadReader()
  const opened = await openFirstPage(file, pdfjs, signal, password)
  const canvas = document.createElement('canvas')
  try {
    await paintPage(opened.page, canvas, 280, signal, 1)
    const image = canvas.toDataURL('image/png')
    if (image === 'data:,') throw new RangeError()
    return { file, name: file.name, size: formatSize(file.size), image, ...opened }
  } catch (error) {
    await opened.close().catch(() => {})
    signal.throwIfAborted()
    throw new Error(friendlyError(error, 'The first page could not be drawn. The PDF may be damaged or use unsupported content.'))
  } finally {
    canvas.width = canvas.height = 0
  }
}
