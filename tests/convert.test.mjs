import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PDFDocument, degrees } from 'pdf-lib'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import { unzipSync } from 'fflate'
import { toolPath, tools } from '../src/data/tools.js'
import { defaults, fileStem, imageKind, layout, pageName, pageText, textResult } from '../src/convert/helpers.js'
import { imageArchive, makePDF } from '../src/convert/write.js'
import { compressPDF } from '../src/convert/compress.js'

const sample = new Uint8Array(await readFile(new URL('../public/sample.pdf', import.meta.url)))
const tiny = new File([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')], 'dot.png')

async function read(bytes) {
  const task = pdfjs.getDocument({ data: bytes.slice(), isEvalSupported: false, useSystemFonts: true })
  const doc = await task.promise
  try {
    const pages = []
    for (let number = 1; number <= doc.numPages; number++) {
      const page = await doc.getPage(number)
      const { items } = await page.getTextContent()
      const { width, height } = page.getViewport({ scale: 1 })
      pages.push({ number, width, height, text: pageText(items) })
    }
    return pages
  } finally { await task.destroy() }
}

test('Only the twenty-four implemented tools have routes', () => {
  assert.equal(tools.filter(toolPath).length, 25)
  assert.equal(tools.filter(t => toolPath(t)?.startsWith('/organise/')).length, 6)
  assert.deepEqual(tools.filter(t => toolPath(t)?.startsWith('/convert/')).map(t => t.icon).sort(),
    ['compress', 'image', 'photo', 'text'])
  assert.ok(tools.filter(t => t.phase > 7).every(t => !toolPath(t)))
})

test('Image checks reject empty, disguised and incomplete inputs', async () => {
  await assert.rejects(imageKind(new File([], 'empty.png')), /empty/)
  await assert.rejects(imageKind(new File([sample], 'fake.jpg')), /real JPG/)
  await assert.rejects(imageKind(new File([new Uint8Array([255,216,255,0])], 'bad.jpg')), /incomplete/)
  await assert.rejects(imageKind(tiny.slice(0, -10)), /incomplete/)
  assert.equal(await imageKind(tiny), 'png')
})

test('Image layout preserves aspect ratio, paper, centring and minimum margins', () => {
  for (const paper of ['A4', 'Letter']) for (const orientation of ['Portrait', 'Landscape', 'Auto']) {
    for (const [width, height] of [[1300,700],[300,900],[720,720]]) {
      const { size, box } = layout(width, height, { ...defaults, paper, orientation })
      const expectedWide = orientation === 'Landscape' || (orientation === 'Auto' && width > height)
      assert.equal(size[0] > size[1], expectedWide)
      assert.ok(Math.abs(box.width / box.height - width / height) < 1e-8)
      assert.ok(Math.abs(box.x * 2 + box.width - size[0]) < 1e-7)
      assert.ok(Math.abs(box.y * 2 + box.height - size[1]) < 1e-7)
      assert.ok(Math.min(box.y, box.x) > 28.34)
    }
  }
  assert.deepEqual(layout(960, 480, { paper: 'Original' }).size, [720, 360])
  assert.throws(() => layout(0, 100, defaults), /dimensions/)
})

test('Two PNGs become two PDF pages with no text or branding', async () => {
  const photo = { kind: 'png', file: tiny }
  const bytes = await makePDF([photo, photo], { ...defaults, paper: 'Letter' })
  assert.deepEqual(await read(bytes), [1,2].map(number => ({ number, width: 612, height: 792, text: '' })))
  const loaded = await PDFDocument.load(bytes, { updateMetadata: false })
  assert.equal(loaded.getProducer(), undefined)
  await assert.rejects(makePDF([], defaults), /Choose/)
})

test('ZIP page names cannot produce subdirectories, traversal or suffix collisions', () => {
  assert.equal(fileStem('....pdf'), 'document')
  assert.equal(pageName('report.PDF', 2, 1000, 'JPG'), 'report-page-0002.jpg')
  assert.doesNotMatch(pageName('../folder\\x.pdf', 3, 12, 'PNG'), /[\\/:]/)
  assert.notEqual(pageName('report.pdf', 1, 10, 'PNG'), pageName('report.pdf', 10, 10, 'PNG'))
})

test('Archive contains the exact image bytes in selection order, including Unicode names', async () => {
  const files = [3,1].map(i => new File([tiny], pageName('हिन्दी.pdf', i, 4, 'PNG')))
  const blob = await imageArchive(files)
  const result = unzipSync(new Uint8Array(await blob.arrayBuffer()))
  assert.deepEqual(Object.keys(result), files.map(f => f.name))
  for (const file of files) assert.deepEqual(result[file.name], new Uint8Array(await file.arrayBuffer()))
})

test('An archive that requires ZIP64 is rejected before reading data', async () => {
  await assert.rejects(imageArchive([{ name: 'long.png', size: 2 ** 32 }]), /ZIP64/)
})

test('Text reconstruction handles spaces, empty line boundaries and Unicode', () => {
  const run = (str, x, y, hasEOL = false) => ({ str, width: 10, height: 12, transform: [12,0,0,12,x,y], hasEOL })
  assert.equal(pageText([run('हिंदी',0,10),run('PDF',14,10,true),run('Hello',0,24),run('!',10,24),run('©',0,42)]),
    'हिंदी PDF\nHello!\n©')
})

test('TXT keeps chosen order, marks empty pages in the UI and refuses all-scan output', async () => {
  const pages = [{number:2,text:'मेरा PDF'},{number:3,text:''},{number:1,text:'Hello'}]
  const output = textResult(pages, 'notes.pdf', 'Page break')
  assert.deepEqual(output.blank,[3])
  assert.equal(await output.file.text(), 'मेरा PDF\n\f\n\n\f\nHello')
  assert.equal(output.file.name, 'notes-text.txt')
  assert.throws(() => textResult([pages[1]], 'scan.pdf', 'Blank line'), /OCR/)
  const actual = await read(sample)
  const result = textResult(actual, 'sample.pdf', 'Blank line')
  assert.match(await result.file.text(), /Seabirds\nin flight/i)
})

test('Every compression preset preserves selectable text, page size and rotation', async () => {
  const pdf = await PDFDocument.create()
  for (let n = 0; n < 10; n++) {
    const p = pdf.addPage([330 + n, 740])
    p.setRotation(degrees(n % 2 ? 90 : 0))
    p.drawText('Record ' + n, {x: 55, y: 50})
  }
  const bytes = await pdf.save({ useObjectStreams: false })
  const source = await read(bytes)
  for (const level of ['Low','Medium','High']) {
    const output = await compressPDF(bytes, level)
    assert.ok(output?.length < bytes.length)
    assert.deepEqual(await read(output), source)
  }
})

test('qpdf recompresses photos differently at Medium and High, preserving page text', async () => {
  const doc = await PDFDocument.create()
  const page = doc.addPage()
  let seed = 47
  const data = Uint8Array.from({length: 700 * 640 * 3}, () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed >>> 24
  })
  // A synthetic RGB image lets us test compression without a private test photo.
  const image = doc.context.flateStream(data, {
    Type: 'XObject', Subtype: 'Image', ColorSpace: 'DeviceRGB', Width: 700, Height: 640, BitsPerComponent: 8
  })
  const key = page.node.newXObject('Photo', doc.context.register(image))
  const ref = doc.context.register(doc.context.flateStream('q 340 0 0 315 20 30 cm ' + key.toString() + ' Do Q\n'))
  page.node.addContentStream(ref)
  page.drawText('Caption', { x: 15, y: 600 })
  const bytes = await doc.save()
  const medium = await compressPDF(bytes, 'Medium')
  const high = await compressPDF(bytes, 'High')
  assert.ok(high.length < medium.length && medium.length < bytes.length)
  assert.deepEqual(await read(high), await read(bytes))
  const again = await compressPDF(high, 'Low')
  assert.ok(!again || again.length < high.length)
})

test('No unsupported preset or invalid byte stream is silently accepted', async () => {
  await assert.rejects(compressPDF(sample, 'Other'), /level/)
  await assert.rejects(compressPDF(new Uint8Array([25,9,0]), 'Low'), /damaged|unsupported/)
})
