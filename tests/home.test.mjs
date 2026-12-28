import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import { findTools, tools, categories } from '../src/data/tools.js'
import { checkFile, openFirstPage, formatSize, locked, damaged, pageDimensions, friendlyError, outOfMemory, unreadable } from '../src/lib/pdf.js'
import { themeValues, defaults, readTheme, saveTheme, luminance } from '../src/lib/theme.js'

const sampleBytes = await readFile(new URL('../public/sample.pdf', import.meta.url))
const sample = new File([sampleBytes], 'sample.PDF', { type: 'application/pdf' })

test('All 25 entries have unique names and the expected group sizes', () => {
  assert.equal(tools.length, 25)
  assert.equal(new Set(tools.map(tool => tool.name)).size, 25)
  assert.deepEqual(categories.map(group => findTools('', group).length), [7, 6, 7, 5])
  assert.ok(tools.every(tool => tool.phase > 1 && tool.phase < 8))
})

test('Filters, keywords and empty results', () => {
  assert.equal(findTools('   JoIN  ')[0].name, 'Merge PDF')
  assert.equal(findTools('delete', 'Organise')[0].name, 'Remove Pages')
  assert.equal(findTools('watermark').length, 2)
  assert.equal(findTools('Hindi English')[0].name, 'Hindi to English')
  assert.equal(findTools('हिंदी')[0].phase, 7)
  assert.equal(findTools('JOIN', 'Security').length, 0)
  assert.equal(findTools('no such tool').length, 0)
})

test('Empty, wrong and disguised files are rejected', async () => {
  await assert.rejects(checkFile(new File(['abc'], 'notes.txt')), /extension/)
  await assert.rejects(checkFile(new File([], 'empty.pdf')), /empty/)
  await assert.rejects(checkFile(new File(['jpg'], 'disguised.pdf')), /genuine PDF/)
})

test('A large file can be checked by reading just its header and trailer', async () => {
  let bytesRead = 0
  const large = {
    name: 'large.pdf', size: 1024 ** 3,
    slice: (start, end) => {
      const piece = sample.slice(start, end)
      bytesRead += piece.size
      return piece
    }
  }
  await checkFile(large)
  assert.ok(bytesRead <= 1024 + 65536)
  assert.equal(formatSize(1024), '1.0 KB')
  assert.equal(formatSize(51 * 1024 ** 2), '51.00 MB')
  assert.equal(formatSize(large.size), '1.00 GB')
})

test('Large files load by range with the real PDF.js parser', async () => {
  const tail = sampleBytes.lastIndexOf('startxref')
  const line = '%' + ' '.repeat(1022) + '\n'
  const big = new File([sampleBytes.subarray(0, tail), line.repeat(1024), sampleBytes.subarray(tail)], 'section.pdf')
  const reader = await openFirstPage(big, pdfjs, new AbortController().signal)
  try {
    assert.equal(reader.count, 2)
    assert.equal((await reader.doc.getPage(2)).pageNumber, 2)
  } finally { await reader.close() }
})

test('Low-memory and file-system errors explain what to try', () => {
  assert.equal(friendlyError(new RangeError('allocation failed')), outOfMemory)
  assert.equal(friendlyError({ name: 'NotReadableError' }), unreadable)
  assert.equal(friendlyError({ name: 'InvalidPDFException' }), damaged)
})

test('Zoom preserves proportions and keeps very large canvases manageable', () => {
  const page = { getViewport: ({ scale }) => ({ width: 100 * scale, height: 200 * scale }) }
  const normal = pageDimensions(page, 400, 2)
  assert.deepEqual(normal, { width: 800, height: 1600 })
  const huge = pageDimensions(page, 10000, 3)
  assert.equal(huge.width * 2, huge.height)
  assert.ok(huge.width * huge.height < 12000001)
  assert.throws(() => pageDimensions({ getViewport: () => ({ width: 0, height: 20 }) }, 120, 1))
})

test('The new page tools are discoverable without presenting future actions as live', () => {
  assert.equal(findTools('sort pages')[0].name, 'Reorder Pages')
  assert.equal(findTools('redaction')[0].phase, 5)
  assert.equal(findTools('images to pdf', 'Convert')[0].phase, 3)
  assert.equal(findTools('merge')[0].phase, 2)
})

test('Truncated PDF fails the end marker check', async () => {
  const truncated = new File([sampleBytes.subarray(0, 600)], 'partial.pdf')
  await assert.rejects(checkFile(truncated), /damaged/)
})

test('The real PDF.js parser rejects a forged header and trailer', async () => {
  const broken = new File(['%PDF-1.4\nnot a page tree\nstartxref\n123\n%%EOF'], 'broken.pdf')
  await checkFile(broken)
  const { signal } = new AbortController()
  await assert.rejects(openFirstPage(broken, pdfjs, signal), { message: damaged })
})

test('Real sample opens in PDF.js and page dimensions and count are correct', async () => {
  await checkFile(sample)
  const { signal } = new AbortController()
  const { count, page, close } = await openFirstPage(sample, pdfjs, signal)
  try {
    assert.equal(count, 2)
    assert.equal(page.getViewport({ scale: 1 }).width, 420)
    assert.equal(page.getViewport({ scale: 1 }).height, 560)
  } finally { await close() }
})

test('Cancelling prevents a pending file from opening', async () => {
  const job = new AbortController()
  job.abort()
  await assert.rejects(openFirstPage(sample, pdfjs, job.signal), { name: 'AbortError' })
})

test('A reader password error maps to a clear message and the task is released', async () => {
  // Simulate only the library error here. Phase 1 never asks for a password.
  let closed = false
  const reader = { getDocument() {
    return { promise: Promise.reject({ name: 'PasswordException' }), destroy: async () => { closed = true } }
  } }
  await assert.rejects(openFirstPage(sample, reader, new AbortController().signal), { message: locked })
  assert.ok(closed)
})

test('System follows the OS. Fixed light/dark override it', () => {
  assert.equal(themeValues(defaults, true).appearance, 'dark')
  assert.equal(themeValues(defaults, false).appearance, 'light')
  assert.equal(themeValues({ mode: 'Dark' }, false).appearance, 'dark')
  assert.equal(themeValues({ mode: 'Light' }, true).appearance, 'light')
})

test('Custom picks readable text for light and dark accent colours', () => {
  assert.equal(luminance('#ffffff'), 1)
  assert.equal(luminance('#000000'), 0)
  const config = { mode: 'Custom', accent: '#ffffcc', background: '#152135' }
  assert.equal(themeValues(config, false).appearance, 'dark')
  assert.equal(themeValues(config, false).style['--on-accent'], '#080814')
  assert.equal(themeValues({ ...config, accent: '#220044' }, false).style['--on-accent'], '#ffffff')
})

test('Only valid appearance preferences are loaded, even with damaged storage', () => {
  const initial = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  let raw = '{'
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
      getItem: () => raw, setItem: (_, value) => { raw = value }
    } })
    assert.deepEqual(readTheme(), defaults)
    raw = JSON.stringify({ ...defaults, background: 'unknown' })
    assert.deepEqual(readTheme(), defaults)
    const choice = { ...defaults, mode: 'Dark' }
    assert.ok(saveTheme(choice))
    assert.deepEqual(readTheme(), choice)
  } finally {
    if (initial) Object.defineProperty(globalThis, 'localStorage', initial)
    else delete globalThis.localStorage
  }
})
