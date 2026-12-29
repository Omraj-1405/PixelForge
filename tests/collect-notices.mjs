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
  if (!docs.length) throw new Error('Missing attribution for ' + name)
  all.push('='.repeat(66), name + ' ' + entry.version + ' | ' + entry.license)
  for (const file of docs) all.push(readFileSync(join(folder, file), 'utf8').trim())
}
writeFileSync('public/THIRD-PARTY-NOTICES.txt', all.join('\n\n') + '\n')
console.log('Notices saved in public. Rebuild to include them in dist.')
