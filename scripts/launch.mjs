// Prepare the static site without asking the host to run any server code.
import {mkdirSync,readFileSync,writeFileSync,unlinkSync} from 'node:fs'
import {dirname} from 'node:path'
import {createHash} from 'node:crypto'
import {pages} from '../src/site/pages.js'
import {parts,lengths,blockSize} from '../src/translate/parts.js'
import {modelFiles} from './translation-files.mjs'

const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const index=readFileSync('dist/index.html','utf8')
for(const {path,title,description} of pages){
  const output='dist/'+(path==='/'?'index':path.slice(1))+'.html'
  const prefix=path.split('/').length>2?'../':'./'
  const html=index.replace(/<title>[^<]*<\/title>/,'<title>'+escape(title)+'</title>')
    .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]+/,(_,start)=>start+escape(description))
    .replace(/(<meta property="og:description" content=")[^"]+/,(_,start)=>start+escape(description))
    .replace(/(<meta property="og:title" content=")[^"]+/,(_,start)=>start+escape(title))
    .replaceAll('="./','="'+prefix)
    .replace('<noscript>', '<noscript><h1>'+escape(title)+'</h1><p>'+escape(description)+'</p>')
  mkdirSync(dirname(output),{recursive:true})
  writeFileSync(output,html)
}

// Keep the originals in public/ for development. Only split generated copies.
for(const [file,length] of Object.entries(lengths)){
  const path='dist/models/hi-en/'+file
  const original=readFileSync(path)
  if(original.length!==length || createHash('sha256').update(original).digest('hex')!==modelFiles[file])throw Error('Unexpected translation asset')
  parts(file).forEach((part,i)=>writeFileSync('dist/models/hi-en/'+part,original.subarray(i*blockSize,(i+1)*blockSize)))
  unlinkSync(path)
}
console.log('Wrote '+pages.length+' routes and split the two oversized translation assets.')
