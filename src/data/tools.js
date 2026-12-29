// Only link tools with a working screen.
export function toolPath(tool) {
  if (tool.phase === 2) return '/organise/' + tool.icon
  if (tool.phase === 3) return '/convert/' + tool.icon
  if (tool.phase === 4) return '/edit/' + tool.icon
  if (tool.phase === 5) return '/security/' + tool.icon
  if (tool.phase === 6) return '/special/' + tool.icon
  if (tool.phase === 7) return '/translate/hi-en'
  return null
}

export const categories = ['Organise', 'Edit', 'Convert', 'Security']

export const tools = [
  // Category, title, short description, icon, colour, phase, extra search words.
  ['Organise', 'Merge PDF', 'Combine PDFs into one file', 'merge', 'violet', 2, 'join append combine'],
  ['Organise', 'Split PDF', 'Split by page or custom ranges', 'split', 'blue', 2, 'separate cut'],
  ['Organise', 'Rotate PDF', 'Turn selected pages or the whole file', 'rotate', 'mint', 2, 'orientation clockwise'],
  ['Organise', 'Extract Pages', 'Save chosen pages as a new PDF', 'extract', 'gold', 2, 'select copy range'],
  ['Organise', 'Remove Pages', 'Delete pages you don’t need', 'remove', 'rose', 2, 'delete discard'],
  ['Organise', 'Reorder Pages', 'Drag pages into a new order', 'reorder', 'cyan', 2, 'arrange sort move'],
  ['Organise', 'Label Cropper', 'Batch crop shipping labels', 'crop', 'cyan', 6, 'print trim address 4x6 grid'],
  ['Edit', 'Editor', 'Add text, images, sign and fill forms', 'edit', 'blue', 4, 'image images signature change text write undo redo'],
  ['Edit', 'Annotate', 'Highlight, draw and add sticky notes', 'pen', 'gold', 4, 'mark comments'],
  ['Edit', 'Stamp', 'Mark pages with a stamp', 'stamp', 'rose', 4, 'approved draft'],
  ['Edit', 'Watermark', 'Add a text or image watermark', 'water', 'violet', 4, 'overlay logo image text opacity rotate'],
  ['Edit', 'Page Numbers', 'Number pages in a PDF', 'numbers', 'cyan', 4, 'pagination'],
  ['Edit', 'Headers & Footers', 'Add text above or below the page', 'margin', 'blue', 4, 'header footer'],
  ['Security', 'Watermark Remover', 'Remove tagged marks from your PDFs', 'erase', 'mint', 5, 'delete watermark objects'],
  ['Convert', 'Compress PDF', 'Reduce file size and compare', 'compress', 'rose', 3, 'size optimise shrink optimize'],
  ['Convert', 'PDF to JPG/PNG', 'Export pages as images in a ZIP', 'image', 'blue', 3, 'jpeg photo picture export zip'],
  ['Convert', 'Images to PDF', 'Turn pictures into a PDF', 'photo', 'gold', 3, 'jpeg jpg png photos'],
  ['Convert', 'Text Extract', 'Copy selectable text from a PDF', 'text', 'violet', 3, 'txt extract text'],
  ['Convert', 'OCR', 'Make scanned pages searchable', 'ocr', 'cyan', 6, 'recognition scan English Hindi searchable'],
  ['Convert', 'Make Scanned PDF', 'Give pages a scanned look', 'scan', 'mint', 6, 'scanner paper tilt grain greyscale grayscale'],
  ['Convert', 'Hindi to English', 'Translate Hindi text and scans', 'translate', 'gold', 7, 'हिंदी हिन्दी translate language'],
  ['Security', 'Add Password', 'Encrypt a PDF with a password', 'lock', 'violet', 5, 'encrypt lock secure'],
  ['Security', 'Redact PDF', 'Permanently remove sensitive content', 'redact', 'rose', 5, 'redaction hide sensitive'],
  ['Security', 'Metadata', 'Edit or clear document properties', 'metadata', 'blue', 5, 'author title details clear'],
  ['Security', 'Unlock', 'Remove a known opening password', 'unlock', 'mint', 5, 'decrypt remove password']
].map(([category, name, line, icon, color, phase, keywords]) =>
  ({ category, name, line, icon, color, phase, keywords }))

export function findTools(query, category = 'All tools') {
  const words = query.toLowerCase().trim().split(/\s+/)
  const matches = tools.filter(tool => {
    if (category !== 'All tools' && tool.category !== category) return false
    const haystack = [tool.name, tool.line, tool.category, tool.keywords].join(' ').toLowerCase()
    return words.every(word => haystack.includes(word))
  })
  // Name matches take priority over keywords, with the original order for ties.
  const rank = tool => words.filter(word => tool.name.toLowerCase().includes(word)).length
  return query.trim() ? matches.sort((a,b) => rank(b)-rank(a)) : matches
}
