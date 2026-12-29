// These helpers don't touch the page, so they also run in the tests.
export const presets = {
  Low: { quality: null, hint: 'Lossless. Repack the PDF without changing image quality.' },
  Medium: { quality: 82, hint: 'Balanced. Recompress suitable images while keeping fine detail.' },
  High: { quality: 52, hint: 'Smaller images. Check small print and diagrams for blur.' }
}

export const defaults = {
  format: 'JPG', dpi: 144, quality: 90, paper: 'A4', orientation: 'Auto',
  margin: 10, level: 'Medium', separator: 'Blank line'
}

export function fileStem(name) {
  const clean = name.replace(/\.(pdf|png|jpe?g)$/i, '')
    .replace(/[\\/:*?"<>|\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, '_')
    .replace(/^[. ]+|[. ]+$/g, '')
  return Array.from(clean).slice(0, 48).join('') || 'document'
}

export function pageName(name, page, total, format) {
  const label = String(page).padStart(Math.max(3, String(total).length), '0')
  return fileStem(name) + '-page-' + label + '.' + format.toLowerCase()
}

// PDF measurements are in points. There are 72 points in an inch.
export function layout(width, height, { paper, orientation, margin }) {
  if (![width, height].every(n => Number.isFinite(n) && n > 0)) throw new Error('Invalid image dimensions.')
  const mm = 72 / 25.4
  if (paper === 'Original') {
    const w = width * 72 / 96, h = height * 72 / 96
    return { size: [w, h], box: { x: 0, y: 0, width: w, height: h } }
  }
  const wide = orientation === 'Landscape' || (orientation === 'Auto' && width > height)
  const size = paper === 'Letter' ? [612, 792] : [210 * mm, 297 * mm]
  if (wide) size.reverse()
  const pad = margin * mm
  const factor = Math.min((size[0] - 2 * pad) / width, (size[1] - 2 * pad) / height)
  if (!(factor > 0)) throw new Error('Choose a smaller margin.')
  const w = width * factor, h = height * factor
  return { size, box: { x: (size[0] - w) / 2, y: (size[1] - h) / 2, width: w, height: h } }
}

export async function imageKind(file) {
  if (!file.size) throw new Error('This image is empty. Choose another JPG or PNG.')
  const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer())
  const match = signature => signature.every((v, i) => bytes[i] === v)
  const jpg = match([255, 216, 255])
  const png = match([137, 80, 78, 71, 13, 10, 26, 10])
  if (!jpg && !png) throw new Error('Choose a real JPG or PNG image. Renaming another type does not convert it.')
  // Some browsers accept broken JPEGs and fill the missing area with grey.
  const tail = new Uint8Array(await file.slice(-65536).arrayBuffer())
  const complete = jpg
    ? tail.some((v, i) => v === 255 && tail[i + 1] === 217)
    : tail.some((v, i) => v === 73 && tail[i+1] === 69 && tail[i+2] === 78 && tail[i+3] === 68 && i + 8 <= tail.length)
  if (!complete) throw new Error('This image looks incomplete. Save a fresh copy and try again.')
  return jpg ? 'jpeg' : 'png'
}

// Preserve the PDF's own reading order. Only infer gaps between adjacent
// horizontal runs when the font does not supply spaces or line breaks.
export function pageText(items) {
  const parts = []
  let prev
  for (const item of items) {
    if (typeof item.str !== 'string') continue
    if (prev && item.str && !prev.hasEOL && prev.transform && item.transform) {
      const [a, b, , , x, y] = prev.transform
      const size = Math.max(1, prev.height || Math.hypot(a, b))
      if (Math.abs(b) < .01 && a > 0 && Math.abs(item.transform[1]) < .01) {
        if (Math.abs(y - item.transform[5]) > size * .65) parts.push('\n')
        else if (item.transform[4] - x - prev.width > size * .16 &&
          !/\s$/.test(prev.str) && !/^\s/.test(item.str)) parts.push(' ')
      }
    }
    parts.push(item.str)
    if (item.hasEOL) parts.push('\n')
    if (item.str || item.hasEOL) prev = item
  }
  return parts.join('').replace(/[ \t]+\n/g, '\n').trim()
}

export function textResult(pages, name, separator) {
  const blank = pages.filter(p => !p.text.trim()).map(p => p.number)
  if (blank.length === pages.length) {
    throw new Error('No selectable text on these pages. This may be a scan or a PDF with outlined letters. Try the OCR tool to read the visible letters.')
  }
  const text = pages.map(p => p.text).join(separator === 'Page break' ? '\n\f\n' : '\n\n')
  const file = new File([text], fileStem(name) + '-text.txt', { type: 'text/plain;charset=utf-8' })
  return { file, text, blank, count: pages.length }
}
