import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PDFDocument, degrees, StandardFonts } from 'pdf-lib'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import { unzipSync } from 'fflate'
import { initialOptions, moveItem, planJob, parseGroups, compactRange, groupsAfter, splitGroups, pageList } from '../src/lib/organise.js'
import { writeDocuments, bundleOutputs } from '../src/lib/writePdf.js'
import { tools } from '../src/data/tools.js'

test('The six Organise links have distinct routes', () => {
  assert.deepEqual(tools.filter(t => t.phase === 2).map(t => t.icon),
    ['merge', 'split', 'rotate', 'extract', 'remove', 'reorder'])
})

test('Page ranges preserve ordering and accept spaces and en dashes', () => {
  assert.deepEqual(parseGroups('4, 1 – 2', 4), [[4], [1, 2]])
  assert.equal(compactRange([4, 1, 2, 3]), '4, 1-3')
  for (const input of ['', '0', '5', '1.2', '-2', '2-', '2,,3', '3-2', '1-3,2', '1, 1', '2e1']) {
    assert.throws(() => parseGroups(input, 4))
  }
})

test('Moves are immutable and every order is a permutation', () => {
  const order = pageList(7)
  for (let from = 0; from < 7; from++) for (let to = 0; to < 7; to++) {
    const next = moveItem(order, from, to)
    assert.equal(next[to], from + 1)
    assert.deepEqual(moveItem(next, to, from), order)
  }
  assert.deepEqual(order, pageList(7))
  assert.deepEqual(moveItem(order, -1, 1), order)
})

test('Invalid jobs cannot create empty, partial or duplicated page trees', () => {
  const files = [{ name: 'notes.pdf', count: 3 }]
  assert.throws(() => planJob('merge', files, {}), /one more/)
  assert.throws(() => planJob('remove', files, { range: '1-3' }), /at least one/)
  assert.throws(() => planJob('rotate', files, { range: '1', angle: 45 }), /angle/)
  for (const order of [[1, 3], [1, 2, 2], [1, 2, 4]]) {
    assert.throws(() => planJob('reorder', files, { order }), /exactly once/)
  }
  assert.throws(() => groupsAfter([1, 1], 3), /between/)
  assert.throws(() => groupsAfter([3], 3), /between/)
  assert.throws(() => splitGroups({ mode: 'every', every: '0' }, 3), /group size/)
  assert.throws(() => splitGroups({ mode: 'cuts', cuts: [] }, 3), /split/)
})

test('All split modes keep the correct boundaries', () => {
  assert.deepEqual(splitGroups(initialOptions('split', 3), 3), [[1], [2], [3]])
  assert.deepEqual(splitGroups({ mode: 'cuts', cuts: [4, 2] }, 5), [[1, 2], [3, 4], [5]])
  assert.deepEqual(splitGroups({ mode: 'every', every: '2' }, 5), [[1, 2], [3, 4], [5]])
  assert.deepEqual(splitGroups({ mode: 'ranges', range: '1-2, 4' }, 5), [[1, 2], [4]])
})

// Each fixture page has unique text, width and (on the middle page) rotation.
// The reader is independent of the writer. A correct page count alone is not enough.
async function fixture(name, labels) {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  for (const label of labels) {
    const page = doc.addPage([300 + label.charCodeAt(0), 500])
    page.drawText(label, { x: 40, y: 350, size: 22, font })
    if (label === 'B') page.setRotation(degrees(90))
  }
  const bytes = await doc.save()
  return { file: new File([bytes], name, { type: 'application/pdf' }), name, count: labels.length, bytes }
}

async function inspect(output, labels, angles) {
  const task = pdfjs.getDocument({ data: output.bytes.slice(), useSystemFonts: true, useWasm: false })
  try {
    const doc = await task.promise
    assert.equal(doc.numPages, labels.length)
    assert.equal(output.count, labels.length)
    for (let n = 0; n < labels.length; n++) {
      const page = await doc.getPage(n + 1)
      const content = await page.getTextContent()
      assert.equal(content.items.map(item => item.str || '').join('').trim(), labels[n])
      assert.equal(page.view[2], 300 + labels.charCodeAt(n))
      assert.equal(page.rotate, angles?.[n] ?? (labels[n] === 'B' ? 90 : 0))
    }
  } finally { await task.destroy() }
}

async function generate(tool, sources, options = {}) {
  const plan = planJob(tool, sources, { ...initialOptions(tool, sources[0].count), ...options })
  const calls = []
  const results = await writeDocuments(sources.map(s => s.file), plan, (done, total) => calls.push([done, total]))
  assert.deepEqual(calls.at(-1), [results.length, results.length])
  for (const source of sources) {
    assert.deepEqual(new Uint8Array(await source.file.arrayBuffer()), source.bytes)
  }
  return results
}

test('Merge follows the chosen file order and keeps the original pages intact', async () => {
  const a = await fixture('a.pdf', 'ABC')
  const b = await fixture('b.pdf', 'DE')
  const [result] = await generate('merge', moveItem([a, b], 1, 0))
  await inspect(result, 'DEABC')
})

test('Rotate adds the angle to existing rotation on marked pages only', async () => {
  const a = await fixture('a.pdf', 'ABC')
  const [right] = await generate('rotate', [a], { range: '2-3', angle: 90 })
  await inspect(right, 'ABC', [0, 180, 90])
  const [left] = await generate('rotate', [a], { range: '2', angle: 270 })
  await inspect(left, 'ABC', [0, 0, 0])
})

test('Extract uses selection order, remove keeps input order and reorder uses every page', async () => {
  const a = await fixture('a.pdf', 'ABC')
  const [extract] = await generate('extract', [a], { range: '3,1' })
  const [remove] = await generate('remove', [a], { range: '2' })
  const [reorder] = await generate('reorder', [a], { order: [3, 1, 2] })
  await inspect(extract, 'CA')
  await inspect(remove, 'AC')
  await inspect(reorder, 'CAB')
})

test('Split writes distinct PDFs and every ZIP entry matches its preview', async () => {
  const a = await fixture('notes.pdf', 'ABCD')
  const outputs = await generate('split', [a], { mode: 'ranges', range: '1-2,4' })
  assert.equal(outputs.length, 2)
  await inspect(outputs[0], 'AB')
  await inspect(outputs[1], 'D')
  const entries = unzipSync(bundleOutputs(outputs))
  assert.deepEqual(Object.keys(entries), outputs.map(o => o.name))
  for (const output of outputs) assert.deepEqual(entries[output.name], output.bytes)
  const pages = await generate('split', [a])
  assert.equal(pages.length, 4)
  for (const [i, page] of pages.entries()) await inspect(page, 'ABCD'[i])
})

test('Unreadable documents and missing pages fail closed', async () => {
  const plan = planJob('extract', [{ name: 'bad.pdf', count: 2 }], { range: '2' })
  await assert.rejects(writeDocuments([new File(['broken'], 'bad.pdf')], plan))
  const a = await fixture('short.pdf', 'A')
  await assert.rejects(writeDocuments([a.file], plan), /missing/)
})
