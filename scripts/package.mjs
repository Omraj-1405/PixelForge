// Run after tests and the Vite build. Package only these project files and built assets.
import { readFileSync, writeFileSync, lstatSync, readdirSync } from 'node:fs'
import { parts } from '../src/translate/parts.js'
import { pages } from '../src/site/pages.js'
import { modelFiles, runtimeFiles } from './translation-files.mjs'
import { ocrFiles } from './ocr-assets.mjs'
import { zipSync, unzipSync } from 'fflate'
import { deepStrictEqual } from 'node:assert'

const sources = [
  ...readdirSync("src/suite").map(name=>"src/suite/"+name),
  "tests/suite.test.mjs",
  ".gitignore",
  "CHECKS.md",
  "HOSTING.md",
  "LICENSES.md",
  "README.md",
  "GUIDE.md",
  "CHANGELOG.md",
  "SECURITY.md",
  "LICENSE",
  "studio.svg",
  "index.html",
  "package-lock.json",
  "package.json",
  "public/THIRD-PARTY-NOTICES.txt",
  "public/_headers",
  "public/app.webmanifest",
  "public/icon-192.png",
  "public/icon-512.png",
  "public/icon-maskable.png",
  "public/mark.svg",
  "public/robots.txt",
  "public/sample.pdf",
  "scripts/check-launch.mjs",
  "scripts/launch.mjs",
  "scripts/ocr-assets.mjs",
  "scripts/offline.mjs",
  "scripts/onnx-license.txt",
  "scripts/onnx-notices.txt",
  "scripts/package.mjs",
  "scripts/prepare-translation.mjs",
  "scripts/translation-files.mjs",
  "scripts/worker-template.js",
  "serve.mjs",
  "src/App.jsx",
  "src/components/Catalogue.jsx",
  "src/components/DropZone.jsx",
  "src/components/Folder.jsx",
  "src/components/Header.jsx",
  "src/components/Icon.jsx",
  "src/components/Options.jsx",
  "src/components/PageTiles.jsx",
  "src/components/Result.jsx",
  "src/convert/Convert.jsx",
  "src/convert/Output.jsx",
  "src/convert/Settings.jsx",
  "src/convert/compress.js",
  "src/convert/convert.css",
  "src/convert/convert.worker.js",
  "src/convert/helpers.js",
  "src/convert/jobs.js",
  "src/convert/write.js",
  "src/data/tools.js",
  "src/edit/Editor.jsx",
  "src/edit/Inspector.jsx",
  "src/edit/Paper.jsx",
  "src/edit/Signature.jsx",
  "src/edit/edit.worker.js",
  "src/edit/editor.css",
  "src/edit/forms.js",
  "src/edit/job.js",
  "src/edit/layout.js",
  "src/edit/pdf.js",
  "src/edit/replace.js",
  "src/index.css",
  "src/lib/organise.js",
  "src/lib/pdf.js",
  "src/lib/readPixels.js",
  "src/lib/runJob.js",
  "src/lib/theme.js",
  "src/lib/writePdf.js",
  "src/main.jsx",
  "src/organise.css",
  "src/pages/Home.jsx",
  "src/pages/Organise.jsx",
  "src/pages/Preview.jsx",
  "src/pro/Batch.jsx",
  "src/pro/Offline.jsx",
  "src/pro/Workspace.jsx",
  "src/pro/batch.js",
  "src/pro/guides.js",
  "src/pro/library.js",
  "src/pro/pro.css",
  "src/pro/queue.js",
  "src/reader.css",
  "src/security/Controls.jsx",
  "src/security/Redactor.jsx",
  "src/security/Security.jsx",
  "src/security/client.js",
  "src/security/document.js",
  "src/security/password.js",
  "src/security/redaction.js",
  "src/security/security.css",
  "src/security/security.worker.js",
  "src/security/settings.js",
  "src/site/Frame.jsx",
  "src/site/SitePage.jsx",
  "src/site/frame.css",
  "src/site/pages.js",
  "src/site/root.js",
  "src/site/site.css",
  "src/special/Options.jsx",
  "src/special/Source.jsx",
  "src/special/Special.jsx",
  "src/special/client.js",
  "src/special/ocr.js",
  "src/special/samples.js",
  "src/special/settings.js",
  "src/special/special.css",
  "src/special/special.worker.js",
  "src/special/write.js",
  "src/translate/Review.jsx",
  "src/translate/Translate.jsx",
  "src/translate/client.js",
  "src/translate/language.js",
  "src/translate/output.js",
  "src/translate/parts.js",
  "src/translate/translation.css",
  "src/translate/translation.worker.js",
  "src/workers/organise.worker.js",
  "tests/collect-notices.mjs",
  "tests/convert.test.mjs",
  "tests/edit.test.mjs",
  "tests/home.test.mjs",
  "tests/launch.test.mjs",
  "tests/organise.test.mjs",
  "tests/pro.test.mjs",
  "tests/security.test.mjs",
  "tests/special.test.mjs",
  "tests/translation.test.mjs",
  "vite.config.js"
]
const entries = Object.create(null)
function include(file) {
  if (!lstatSync(file).isFile()) throw new Error('Expected a normal file at ' + file)
  entries['pixelforge/' + file] = new Uint8Array(readFileSync(file))
}
for (const file of sources) include(file)
for (const {path} of pages) include('dist/'+(path==='/'?'index':path.slice(1))+'.html')
for (const file of ['_headers','robots.txt', 'app.webmanifest', 'sw.js', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'sample.pdf', 'mark.svg', 'THIRD-PARTY-NOTICES.txt']) include('dist/' + file)
for (const name of readdirSync('dist/assets').sort()) {
  if (/^[a-zA-Z0-9_.-]+\.(m?js|css|woff2|svg|wasm)$/.test(name)) include('dist/assets/' + name)
}
for(const name of readdirSync("dist/portrait"))include("dist/portrait/"+name)
for (const file of Object.keys(ocrFiles)) include('dist/ocr/' + file)
for (const file of Object.keys(modelFiles).flatMap(parts)) include('dist/models/hi-en/' + file)
for (const file of runtimeFiles) include('dist/runtime/' + file)
// The deployment ZIP starts at index.html. It excludes all source and tooling.
function save(destination,files) {
  const archive = zipSync(files,{level:4})
  const unpacked = unzipSync(archive)
  deepStrictEqual(Object.keys(unpacked).sort(),Object.keys(files).sort())
  for (const name of Object.keys(files)) deepStrictEqual(unpacked[name],files[name])
  writeFileSync(destination,archive,{flag:'wx'})
  console.log('Wrote '+destination+' with '+Object.keys(files).length+' checked files.')
}
save('PixelForge-Studio.zip',entries)
const prefix='pixelforge/dist/'
const site=Object.entries(entries).filter(([name])=>name.startsWith(prefix))
save('PixelForge-Studio-Web.zip',Object.fromEntries(site.map(([name,bytes])=>[name.slice(prefix.length),bytes])))
