import {asset} from '../site/root.js'
import { friendlyError, previewFile } from '../lib/pdf.js'
import { fileStem, imageKind, pageName, pageText, textResult } from './helpers.js'

export function workerJob(task, files, options, signal, progress) {
  signal.throwIfAborted()
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./convert.worker.js', import.meta.url), { type: 'module' })
    function finish(error, output) {
      worker.terminate()
      signal.removeEventListener('abort', stop)
      if (error) reject(error)
      else resolve(output)
    }
    const stop = () => finish(signal.reason)
    signal.addEventListener('abort', stop, { once: true })
    worker.onerror = event => {
      event.preventDefault()
      finish(new Error('The conversion worker stopped. Reload the app or try fewer files.'))
    }
    worker.onmessage = ({ data }) => {
      if (data.message) progress(data.message)
      else finish(data.error ? new Error(data.error) : null, data.output)
    }
    try { worker.postMessage({ task, files, options }) }
    catch (error) { finish(error) }
  })
}

function encode(canvas, type, quality) {
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (blob?.size && blob.type === type) resolve(blob)
    else reject(new Error('The browser could not encode this image. Choose a lower resolution or smaller source.'))
  }, type, quality))
}

// The browser honours camera orientation, while raw JPEG embedding ignores
// EXIF. Bake the orientation into the pixels only when metadata may require it.
async function hasExif(file, kind) {
  const bytes = new Uint8Array(await file.slice(0, 262144).arrayBuffer())
  const tag = kind === 'jpeg' ? [69,120,105,102,0,0] : [101,88,73,102]
  return bytes.some((b, i) => b === tag[0] && tag.every((v, j) => v === bytes[i+j]))
}

let nextId = 0
export async function openPhoto(file, signal) {
  let kind = await imageKind(file)
  signal.throwIfAborted()
  const image = new Image()
  const url = URL.createObjectURL(file)
  let retained = false
  const stop = () => image.removeAttribute('src')
  signal.addEventListener('abort', stop, { once: true })
  try {
    image.src = url
    await image.decode()
    signal.throwIfAborted()
    const width = image.naturalWidth, height = image.naturalHeight
    if (!width || !height) throw new Error('Invalid dimensions')
    const name = file.name
    if (await hasExif(file, kind)) {
      signal.throwIfAborted()
      const canvas = document.createElement('canvas')
      try {
        canvas.width = width
        canvas.height = height
        canvas.getContext('2d').drawImage(image, 0, 0)
        file = await encode(canvas, kind === 'jpeg' ? 'image/jpeg' : 'image/png', .97)
      } finally { canvas.width = canvas.height = 0 }
    }
    signal.throwIfAborted()
    retained = true
    return { id: ++nextId, file, kind, name, url, width, height }
  } catch (error) {
    signal.throwIfAborted()
    throw new Error(friendlyError(error, 'This image is damaged, unsupported or too large to decode. Try a smaller JPG or PNG.'))
  } finally {
    signal.removeEventListener('abort', stop)
    if (!retained) URL.revokeObjectURL(url)
  }
}

// Only PDF.js reads the source PDF. It parses in its local worker. Drawing
// and asynchronous browser image encoding happen one page at a time.
export async function raster(page, name, total, options, signal) {
  signal.throwIfAborted()
  const canvas = document.createElement('canvas')
  const viewport = page.getViewport({ scale: options.dpi / 72 })
  const width = Math.ceil(viewport.width), height = Math.ceil(viewport.height)
  const type = options.format === 'PNG' ? 'image/png' : 'image/jpeg'
  let task
  const cancel = () => task?.cancel()
  try {
    canvas.width = width
    canvas.height = height
    if (canvas.width !== width || canvas.height !== height || !canvas.getContext('2d')) throw new RangeError()
    task = page.render({ canvas, viewport, background: 'white' })
    signal.addEventListener('abort', cancel, { once: true })
    await task.promise
    signal.throwIfAborted()
    const blob = await encode(canvas, type, options.quality / 100)
    signal.throwIfAborted()
    const filename = pageName(name, page.pageNumber, total, options.format)
    return { file: new File([blob], filename, { type }), width, height, number: page.pageNumber }
  } finally {
    signal.removeEventListener('abort', cancel)
    canvas.width = canvas.height = 0
  }
}

export async function sampleFiles(photos, signal) {
  const resp = await fetch(asset('sample.pdf'), { signal })
  if (!resp.ok) throw new Error('Could not open the sample. Try a local file.')
  const sample = new File([await resp.blob()], 'Coastal field notes.pdf', { type: 'application/pdf' })
  if (!photos) return [sample]
  const source = await previewFile(sample, signal)
  try {
    const images = []
    for (let i = 1; i <= source.count; i++) {
      const options = { dpi: 96, format: i % 2 ? 'JPG' : 'PNG', quality: 92 }
      const image = await raster(await source.doc.getPage(i), source.name, source.count, options, signal)
      images.push(image.file)
    }
    return images
  } finally { await source.close() }
}

async function readPages(source, numbers, options, asText, signal, progress) {
  const pages = []
  for (const [index, number] of numbers.entries()) {
    signal.throwIfAborted()
    progress((asText ? 'Reading' : 'Rendering') + ' page ' + (index + 1) + ' of ' + numbers.length + '…')
    let page
    try {
      page = await source.doc.getPage(number)
      signal.throwIfAborted()
      if (asText) {
        const content = await page.getTextContent()
        pages.push({ number, text: pageText(content.items) })
      } else pages.push(await raster(page, source.name, source.count, options, signal))
    } catch (error) {
      signal.throwIfAborted()
      const help = asText ? 'Try a fresh PDF.' : 'Try a lower resolution or fewer pages.'
      throw new Error(friendlyError(error, 'Could not convert page ' + number + '. ' + help))
    } finally { page?.cleanup() }
  }
  signal.throwIfAborted()
  return pages
}

export async function convert(id, sources, numbers, options, signal, progress) {
  const first = sources[0]
  const stem = fileStem(first.name)
  const pdf = (bytes, suffix) => new File([bytes], stem + suffix + '.pdf', { type: 'application/pdf' })
  if (id === 'photo') {
    const inputs = sources.map(({ file, kind }) => ({ file, kind }))
    const bytes = await workerJob('photo', inputs, options, signal, progress)
    return { files: [pdf(bytes, '-images')] }
  }
  if (id === 'compress') {
    if(options.target && !(options.target>=1&&Number.isFinite(options.target)))throw Error('Choose a valid target in KB.')
    const bytes = await workerJob('compress', [first.file], options, signal, progress)
    const file = bytes ? pdf(bytes, '-compressed') : first.file
    const target=options.target*1024
    if(target&&file.size>target){
      const {PDFDocument}=await import('pdf-lib')
      for(const [dpi,quality] of [[144,82],[110,65],[86,52],[72,42],[54,36],[40,25]]){
        const doc=await PDFDocument.create()
        let size=0
        for(let n=1;n<=first.count;n++){
          progress('Fitting '+options.target+' KB · '+dpi+' dpi · page '+n+' of '+first.count)
          const page=await first.doc.getPage(n),{width,height}=page.getViewport({scale:1})
          const pic=await raster(page,first.name,first.count,{dpi,format:'JPG',quality},signal)
          page.cleanup()
          size+=pic.file.size
          if(size>target)break
          doc.addPage([width,height]).drawImage(await doc.embedJpg(await pic.file.arrayBuffer()),{x:0,y:0,width,height})
        }
        if(size>target)continue
        const result=pdf(await doc.save(),'-image-only')
        if(result.size<=target)return {files:[result],before:first.file.size,level:'Image only · '+dpi+' dpi'}
      }
      throw Error('This PDF cannot fit the requested size at the available resolutions. Raise the target or split it first.')
    }
    return { files: [file], unchanged: !bytes, before: first.file.size, level: options.level }
  }
  const pages = await readPages(first, numbers, options, id === 'text', signal, progress)
  if (id === 'text') return textResult(pages, first.name, options.separator)
  const archive = await workerJob('zip', pages.map(p => p.file), options, signal, progress)
  const zip = new File([archive], stem + '-' + options.format.toLowerCase() + '.zip', { type: 'application/zip' })
  return { pages, zip, format: options.format }
}
