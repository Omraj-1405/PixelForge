// Recreate the attribution file from the locked, installed packages.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const packages = JSON.parse(readFileSync('package-lock.json', 'utf8')).packages
const all = ['PixelForge • Third-party notices for the browser build and direct build tools',
  'See LICENSES.md for scope. The original licence text follows each package name.']

for (const [folder, entry] of Object.entries(packages)) {
  if (!folder || entry.optional) continue
  const name = folder.split('node_modules/').at(-1)
  if (entry.dev && !['vite', '@tailwindcss/vite', 'tailwindcss'].includes(name)) continue
  const docs = readdirSync(folder).filter(file => /^(license|notice|copyrightnotice)(\..+)?$/i.test(file))
  if (name === '@arshad-shah/qpdf-wasm') docs.push('THIRD_PARTY_LICENSES')
  if (!docs.length) throw new Error('Missing attribution for ' + name)
  all.push('='.repeat(66), name + ' ' + entry.version + ' | ' + entry.license)
  for (const file of docs) all.push(readFileSync(join(folder, file), 'utf8').trim())
}
writeFileSync('public/THIRD-PARTY-NOTICES.txt', all.join('\n\n') + '\n')
console.log('Notices saved in public. Rebuild to include them in dist.')
