import { run } from '@arshad-shah/qpdf-wasm'
import { presets } from './helpers.js'

// A fresh worker runs qpdf in memory. The two files below exist only in WASM.
// Keep real text, vectors and page structure instead of turning pages into scans.
export async function compressPDF(bytes, level, wasmUrl) {
  if (!Object.hasOwn(presets, level)) throw new Error('Choose a compression level.')
  const { quality } = presets[level]
  const args = [
    '--object-streams=generate', '--compress-streams=y',
    '--recompress-flate', '--compression-level=9', '--remove-unreferenced-resources=yes'
  ]
  if (quality) args.push('--optimize-images', '--jpeg-quality=' + quality)
  const result = await run([...args, 'input.pdf', 'output.pdf'], { 'input.pdf': bytes }, { wasmUrl })
  const output = result.files['output.pdf']
  if (result.exitCode !== 0 || !output?.length) {
    if (/password|encrypted/i.test(result.stderr)) throw new Error('This PDF is locked. Choose an unlocked copy.')
    if (/memory|allocation/i.test(result.stderr)) throw new RangeError()
    throw new Error('The PDF could not be compressed cleanly. It may be damaged or unsupported. Try a fresh copy.')
  }
  // Never offer a larger file as an improvement.
  return output.byteLength < bytes.byteLength ? output : null
}
