// Recreate the attribution file from the locked, installed packages.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const packages = JSON.parse(readFileSync('package-lock.json', 'utf8')).packages
const all = ['PixelForge • Third-party notices for the browser build and direct build tools',
  'See LICENSES.md for scope. The original licence text follows each package name.']

for (const [folder, entry] of Object.entries(packages)) {
  if (!folder || entry.optional) continue
  const name = folder.split('node_modules/').at(-1)
  if (entry.dev && !['vite', '@tailwindcss/vite', 'tailwindcss', 'buffer', 'ieee754', 'base64-js'].includes(name)) continue
  const docs = readdirSync(folder).filter(file => /^(license|licence|license-mit|notice|copyrightnotice)(\..+)?$/i.test(file))
  if (name === '@arshad-shah/qpdf-wasm') docs.push('THIRD_PARTY_LICENSES')
  if (name === 'tesseract.js') docs.push('dist/worker.min.js.LICENSE.txt','dist/tesseract.min.js.LICENSE.txt')
  if (name.startsWith('onnxruntime-')) {
    all.push('='.repeat(66),name+' '+entry.version+' | MIT | See Microsoft ONNX Runtime licence and notices below.')
    continue
  }
  if (name === 'guid-typescript') {
    all.push(name+' '+entry.version+' | ISC | nicolas, https://github.com/NicolasDeveloper/guid-typescript',
      'Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies.',
      'THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.')
    continue
  }
  if (name === 'tr46') {
    all.push('tr46 ' + entry.version + ' | MIT | Sebastian Mayr. Node-only helper, excluded from browser output.')
    continue
  }
  if (name.startsWith('@tesseract.js-data/')) {
    // The package metadata and the trained model have different licences.
    all.push('='.repeat(66), name + ' ' + entry.version + ' | Npm distribution declares MIT. No wrapper code is shipped.',
      'Training data from Tesseract tessdata_best (4.0.0_best_int, integer conversion by naptha/tessdata).',
      'https://github.com/tesseract-ocr/tessdata_best | Apache-2.0. See Apache licence in the tesseract.js-core notice.')
    continue
  }
  if(name==='qrcode-generator'){
    all.push(name+' '+entry.version+' | MIT | Copyright (c) 2009 Kazuhiko Arase',
      readFileSync('node_modules/gifenc/LICENSE.md','utf8').slice(readFileSync('node_modules/gifenc/LICENSE.md','utf8').indexOf('Permission is hereby granted')))
    continue
  }
  if(name==='@mediapipe/selfie_segmentation'){
    all.push(name+' '+entry.version+' | Apache-2.0 | Google MediaPipe Selfie Segmentation, including bundled model assets. See Apache licence below.')
    continue
  }
  if (!docs.length) throw new Error('Missing attribution for ' + name)
  all.push('='.repeat(66), name + ' ' + entry.version + ' | ' + entry.license)
  for (const file of docs) all.push(readFileSync(join(folder, file), 'utf8').trim())
}
all.push('='.repeat(66),'OPUS-MT Hindi to English | Helsinki-NLP | Apache-2.0 per original model card',
  'https://huggingface.co/Helsinki-NLP/opus-mt-hi-en',
  'ONNX conversion and quantization by Xenova. No separate licence field in this conversion card.',
  'https://huggingface.co/Xenova/opus-mt-hi-en/tree/99853100ed9d932987a6816e8cf7b1b6742a6116',
  'Used unchanged. See Apache licence text above.',
  'Microsoft ONNX Runtime (89f8206ba4f1c22c39e0297fb55272e8ce8cd7d0)',
  readFileSync('scripts/onnx-license.txt','utf8'),readFileSync('scripts/onnx-notices.txt','utf8'))
writeFileSync('public/THIRD-PARTY-NOTICES.txt', all.join('\n\n') + '\n')
console.log('Notices saved in public. Rebuild to include them in dist.')
