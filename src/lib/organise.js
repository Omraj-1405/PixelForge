// Page numbers in the UI start at 1. Only the writer converts them to indexes.
export const pageList = count => Array.from({ length: count }, (_, i) => i + 1)
export const countLabel = (n, word = 'page') => n + ' ' + word + (n === 1 ? '' : 's')

export function moveItem(items, from, to) {
  if (![from, to].every(n => Number.isInteger(n) && n >= 0 && n < items.length)) return items
  const copy = [...items]
  copy.splice(to, 0, copy.splice(from, 1)[0])
  return copy
}

// Commas separate outputs for Split. The other tools use a single selection.
export function parseGroups(text, count) {
  if (!text.trim()) throw new Error('Enter page numbers or select a page below.')
  const seen = new Set()
  return text.split(',').map(part => {
    const match = part.trim().match(/^(\d+)(?:\s*[-–—]\s*(\d+))?$/)
    if (!match) throw new Error('Use whole page numbers and ranges, such as 1, 3-5.')
    const first = Number(match[1])
    const last = Number(match[2] || match[1])
    if (first < 1 || first > count || last < 1 || last > count) {
      throw new Error('Choose a page between 1 and ' + count + '.')
    }
    if (first > last) throw new Error('Start each range with the smaller page number.')
    const group = []
    for (let n = first; n <= last; n++) {
      if (seen.has(n)) throw new Error('Page ' + n + ' appears twice. Use each page only once.')
      seen.add(n)
      group.push(n)
    }
    return group
  })
}

export function compactRange(numbers) {
  const parts = []
  for (let i = 0; i < numbers.length; i++) {
    const start = numbers[i]
    while (numbers[i + 1] === numbers[i] + 1) i++
    parts.push(start === numbers[i] ? String(start) : start + '-' + numbers[i])
  }
  return parts.join(', ')
}

export function initialOptions(tool, count) {
  return {
    order: pageList(count), angle: 90, mode: 'pages', every: count === 1 ? '1' : '2',
    range: tool === 'rotate' && count ? compactRange(pageList(count)) : '',
    cuts: []
  }
}

export function groupsAfter(cuts, count) {
  const boundaries = [...cuts].sort((a, b) => a - b)
  if (boundaries.some((n, i) => !Number.isInteger(n) || n < 1 || n >= count || boundaries[i - 1] === n)) {
    throw new Error('Place a split between two pages.')
  }
  let start = 1
  return [...boundaries, count].map(end => {
    const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i)
    start = end + 1
    return pages
  })
}

export function splitGroups(options, count) {
  if (options.mode === 'ranges') return parseGroups(options.range, count)
  if (options.mode === 'cuts') {
    if (!options.cuts.length) throw new Error('Choose at least one place to split the document.')
    return groupsAfter(options.cuts, count)
  }
  if (options.mode === 'pages') return pageList(count).map(n => [n])
  if (options.mode !== 'every' || !/^\d+$/.test(options.every) ||
      Number(options.every) < 1 || Number(options.every) > count) {
    throw new Error('Enter a group size between 1 and ' + count + '.')
  }
  const step = Number(options.every)
  const groups = []
  const numbers = pageList(count)
  for (let i = 0; i < count; i += step) groups.push(numbers.slice(i, i + step))
  return groups
}

// An output contains one or more source segments. Keep planning independent
// from rendering and PDF writing so tests can check the order before export.
export function planJob(tool, files, options) {
  if (!files.length) throw new Error('Choose a PDF to get started.')
  const { name, count } = files[0]
  if (files.some(file => !Number.isInteger(file.count) || file.count < 1)) {
    throw new Error('One document has no readable pages.')
  }
  // Reserve space in the name for page ranges and a suffix. Avoid cut surrogate pairs.
  const base = name.replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, '_').trim()
  const stem = Array.from(base).slice(0, 55).join('') || 'document'
  const single = (pages, rotation = 0, selected = []) => ({ index: 0, pages, rotation, selected })
  const all = pageList(count)
  let selected = []
  let outputs = []
  if (tool === 'merge') {
    if (files.length < 2) throw new Error('Add one more PDF to merge the files.')
    const parts = files.map((file, index) => ({ index, pages: pageList(file.count) }))
    outputs = [{ name: stem + '-merged.pdf', parts }]
  } else if (tool === 'split') {
    const groups = splitGroups(options, count)
    const digits = String(groups.length).length
    outputs = groups.map((pages, i) => ({
      name: stem + '-part-' + String(i + 1).padStart(digits, '0') + '-p' + compactRange(pages) + '.pdf',
      parts: [single(pages)]
    }))
    selected = groups.flat()
  } else if (tool === 'reorder') {
    const { order } = options
    if (order.length !== count || new Set(order).size !== count ||
        order.some(n => !Number.isInteger(n) || n < 1 || n > count)) {
      throw new Error('Keep every page exactly once when reordering.')
    }
    outputs = [{ name: stem + '-reordered.pdf', parts: [single(order)] }]
  } else {
    selected = parseGroups(options.range, count).flat()
    const marked = new Set(selected)
    if (tool === 'rotate') {
      if (![90, 180, 270].includes(options.angle)) throw new Error('Choose a rotation angle.')
      outputs = [{ name: stem + '-rotated.pdf', parts: [single(all, options.angle, selected)] }]
    } else if (tool === 'extract') {
      outputs = [{ name: stem + '-extracted.pdf', parts: [single(selected)] }]
    } else if (tool === 'remove') {
      const kept = all.filter(n => !marked.has(n))
      if (!kept.length) throw new Error('Keep at least one page in the PDF.')
      outputs = [{ name: stem + '-trimmed.pdf', parts: [single(kept)] }]
    } else throw new Error('Unknown page tool.')
  }
  const total = outputs.reduce((sum, o) => sum + o.parts.reduce((n, part) => n + part.pages.length, 0), 0)
  return { outputs, total, selected, zipName: stem + '-split.zip' }
}
