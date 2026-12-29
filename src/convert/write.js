import { Zip, ZipPassThrough } from 'fflate'
import { layout } from './helpers.js'

export async function makePDF(photos, options, progress = () => {}) {
  if (!photos.length) throw new Error('Choose one or more JPG or PNG files.')
  const { PDFDocument } = await import('pdf-lib')
  const doc = await PDFDocument.create({ updateMetadata: false })
  for (const [index, photo] of photos.entries()) {
    progress('Placing image ' + (index + 1) + ' of ' + photos.length + '…')
    const bytes = await photo.file.arrayBuffer()
    let image
    try {
      image = photo.kind === 'jpeg' ? await doc.embedJpg(bytes) : await doc.embedPng(bytes)
      const { size, box } = layout(image.width, image.height, options)
      doc.addPage(size).drawImage(image, box)
      await image.embed()
    } catch (error) {
      if (error instanceof RangeError) throw error
      throw new Error('Could not place image ' + (index + 1) + '. Re-save it as a standard JPG or PNG and try again.')
    }
  }
  progress('Saving the PDF…')
  return doc.save({ useObjectStreams: true, updateFieldAppearances: false })
}

// JPG and PNG data is already compressed. Feed it to the ZIP one chunk at a
// time so we don't have to keep a second uncompressed copy of every file.
export async function imageArchive(files, progress = () => {}) {
  // The ZIP writer uses 32-bit offsets. Warn before creating an unusable ZIP.
  const length = files.reduce((sum, file) => sum + file.size + 92 + new TextEncoder().encode(file.name).length * 2, 22)
  if (files.length >= 65535 || length >= 4294967295) {
    throw new Error('This export needs a ZIP64 archive. Choose fewer pages or a lower resolution and export in batches.')
  }
  const parts = []
  const zip = new Zip((error, bytes) => {
    if (error) throw error
    parts.push(new Blob([bytes]))
  })
  for (const [index, file] of files.entries()) {
    progress('Packing image ' + (index + 1) + ' of ' + files.length + '…')
    const entry = new ZipPassThrough(file.name)
    zip.add(entry)
    const reader = file.stream().getReader()
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      entry.push(value)
    }
    entry.push(new Uint8Array(0), true)
  }
  zip.end()
  return new Blob(parts, { type: 'application/zip' })
}
