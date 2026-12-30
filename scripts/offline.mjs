// Build the offline allowlist from the finished Vite output, including its
// generated worker and WASM names. Private documents never enter this list.
import {readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {relative,join} from 'node:path'
const base='dist'
const files=readdirSync(base,{recursive:true,withFileTypes:true})
  .filter(e=>e.isFile() && !['sw.js','_headers','robots.txt'].includes(e.name))
  .map(e=>relative(base,join(e.parentPath,e.name)).replaceAll('\\','/')).sort()
// Fetch the entry page and current assets first, then warm the other routes.
files.sort((a,b)=>Number(b==='index.html')-Number(a==='index.html'))
const bytes=path=>readFileSync(join(base,path))
const group=name=>name.startsWith('ocr/')?'ocr':/^(runtime|models)\//.test(name)?'translate':'app'
const template=readFileSync('scripts/worker-template.js','utf8')
const packs={}
for(const key of ['app','ocr','translate']){
  const list=files.filter(f=>group(f)===key)
  if (!list.length) throw new Error('Missing offline files for '+key)
  const hash=createHash('sha256').update(template)
  let size=0
  for(const f of list) {
    if(!/^[a-zA-Z0-9_./-]+$/.test(f)||f.includes('..')) throw new Error('Unexpected build path')
    const content=bytes(f)
    size+=content.length
    hash.update(f).update(content)
  }
  packs[key]={list,size,revision:hash.digest('hex').slice(0,20)}
}
writeFileSync('dist/sw.js','const PACKS='+JSON.stringify(packs)+'\n'+template)
console.log('Prepared '+files.length+' static resources for offline use.')
