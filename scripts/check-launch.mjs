// Check the files that will actually be published, without any network calls.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { pages } from '../src/site/pages.js'
import { modelCache, parts } from '../src/translate/parts.js'
import { modelFiles } from './translation-files.mjs'
const read=file=>readFileSync('dist/'+file)
const files=readdirSync('dist',{recursive:true}).map(f=>f.replaceAll('\\','/')).filter(f=>statSync('dist/'+f).isFile())
const sizes=files.map(f=>read(f).length)
assert.ok(files.length<=1000 && Math.max(...sizes)<=25*1024**2,'Cloudflare Pages direct upload limit')
assert.ok(files.includes('_headers') && files.includes('robots.txt'))
const escape=text=>text.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
for(const page of pages){
  const name=page.path==='/'?'index.html':page.path.slice(1)+'.html'
  const html=read(name).toString()
  assert.ok(html.includes('<title>'+escape(page.title)+'</title>'),name)
  for(const field of ['name="description"','property="og:description"']){
    assert.ok(html.includes(field+' content="'+escape(page.description)+'"'),name)
  }
  assert.ok(html.includes('property="og:title" content="'+escape(page.title)+'"'))
  for(const [,path] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
    const asset=new URL(path,'https://check.test'+page.path)
    assert.equal(asset.origin,'https://check.test')
    assert.ok(files.includes(asset.pathname.slice(1)),name+' → '+path)
  }
}
const index=read('index.html').toString()
const entry=read(index.match(/src="\.\/(assets\/[^"]+.js)"/)[1])
assert.ok(entry.length<500000,'Main script size regression')
const packs=JSON.parse(read('sw.js').toString().split('\n')[0].slice('const PACKS='.length))
assert.deepEqual(Object.values(packs).flatMap(p=>p.list).sort(),files.filter(f=>!['robots.txt','_headers','sw.js'].includes(f)).sort())
for(const pack of Object.values(packs))assert.equal(pack.list.reduce((n,f)=>n+read(f).length,0),pack.size)
const root='https://check.test/models/hi-en/'
const loader=modelCache(root, async url=>new Response(read(new URL(url).pathname.slice(1))))
for(const [file,hash] of Object.entries(modelFiles)){
  const response=await loader.match(root+file)
  const data=response?new Uint8Array(await response.arrayBuffer()):read('models/hi-en/'+file)
  assert.equal(createHash('sha256').update(data).digest('hex'),hash)
  for(const part of parts(file))assert.ok(packs.translate.list.includes('models/hi-en/'+part))
}
console.log('Launch checks passed',JSON.stringify({routes:pages.length,files:files.length,largest:Math.max(...sizes),main:entry.length,gzip:gzipSync(entry).length,app:packs.app.size,ocr:packs.ocr.size,translate:packs.translate.size}))
