import { PDFDocument, degrees } from 'pdf-lib'
import { zipSync } from 'fflate'

// This module runs inside a dedicated worker. Original bytes are never written to.
export async function writeDocuments(files, plan, progress = () => {}) {
  const sources = new Map()
  const results = []
  for (const output of plan.outputs) {
    const target = await PDFDocument.create({ updateMetadata: false })
    for (const part of output.parts) {
      const file = files[part.index]
      if (!sources.has(part.index)) {
        if (!file) throw new Error('Missing input file.')
        const data = await file.arrayBuffer()
        const pdf = await PDFDocument.load(data, { updateMetadata: false, throwOnInvalidObject: true })
        sources.set(part.index, pdf)
      }
      const source = sources.get(part.index)
      const indexes = part.pages.map(n => n - 1)
      if (indexes.some(i => !Number.isInteger(i) || i < 0 || i >= source.getPageCount())) {
        throw new Error('A selected page is missing from the input.')
      }
      // Copy the actual PDF page objects. Text and vector graphics stay sharp.
      const copies = await target.copyPages(source, indexes)
      const selected = new Set(part.selected)
      copies.forEach((page, i) => {
        if (part.rotation && selected.has(part.pages[i])) {
          const angle = (page.getRotation().angle + part.rotation + 360) % 360
          page.setRotation(degrees(angle))
        }
        target.addPage(page)
      })
      if (plan.outputs.length === 1) sources.delete(part.index)
    }
    const count = target.getPageCount()
    if (!count) throw new Error('The result would be empty.')
    const bytes = await target.save({ addDefaultPage: false, updateFieldAppearances: false })
    results.push({ name: output.name, count, bytes })
    progress(results.length, plan.outputs.length)
  }
  return results
}

export function bundleOutputs(outputs) {
  const entries = Object.create(null)
  for (const { name, bytes } of outputs) entries[name] = bytes
  // PDFs are already compressed. Store avoids an expensive second pass.
  return zipSync(entries, { level: 0 })
}
