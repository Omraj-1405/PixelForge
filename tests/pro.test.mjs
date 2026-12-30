import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {bookKey,catalog,cleaned,currentTool,destinations,pathFor,readBook,saveBook,shortcut,updateBook} from '../src/pro/library.js'
import {guides} from '../src/pro/guides.js'
import {operations,runQueue,resultName} from '../src/pro/queue.js'
import {imageArchive} from '../src/convert/write.js'
import {unzipSync} from 'fflate'

test('44 tool guides and the batch guide each have steps, a question and an answer',()=>{
  assert.equal(catalog.length,45)
  for(const tool of catalog){
    assert.equal(currentTool(pathFor(tool)),tool)
    const [steps,question,answer]=guides[tool.icon]
    assert.equal(steps.length,3)
    assert.match(question,/\?$/)
    assert.ok(answer.length>30)
  }
})

test('Saved tool names are allowlisted and never include document data',()=>{
  const value=cleaned({recent:['Merge PDF','Tax.pdf','Merge PDF',{},'Rotate PDF'],favourites:['OCR',null,'OCR'],text:'private',pass:'abc'})
  assert.deepEqual(value,{recent:['Merge PDF','Rotate PDF'],favourites:['OCR']})
  assert.deepEqual(cleaned(null),{recent:[],favourites:[]})
})

test('New visits move to the front and clearing recent leaves favourites intact',()=>{
  let book=updateBook(cleaned({}),'star','OCR')
  for(const t of catalog) book=updateBook(book,'visit',t.name)
  book=updateBook(book,'visit','OCR')
  assert.equal(book.recent[0],'OCR')
  assert.equal(book.recent.length,8)
  book=updateBook(book,'clear')
  assert.deepEqual(book,{recent:[],favourites:['OCR']})
  assert.deepEqual(updateBook(book,'star','OCR').favourites,[])
})

test('Unavailable or broken local storage does not break the workspace',()=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  try {
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
      getItem(key){assert.equal(key,bookKey);return 'bad json'},setItem(){throw Error('storage blocked')}
    }})
    assert.deepEqual(readBook(),{recent:[],favourites:[]})
    assert.equal(saveBook({recent:['OCR']}),false)
  } finally {
    if(previous) Object.defineProperty(globalThis,'localStorage',previous)
    else delete globalThis.localStorage
  }
})

test('Only tools that accept the current output type are offered',()=>{
  const next=(key,type)=>destinations(key,type).map(t=>t.icon)
  assert.deepEqual(next('image','images'),['photo'])
  assert.deepEqual(next('lock','locked'),['unlock'])
  assert.equal(next('merge','pdf')[0],'compress')
  for(const key of ['merge','photo','unlock'])assert.ok(!next('merge','pdf').includes(key))
  assert.ok(next('batch','pdf').includes('edit'))
})

test('Shortcuts avoid text input, modal dialogs, composition and browser combinations',()=>{
  const run=(key,add={})=>shortcut({key,...add},true,false)
  assert.equal(run('b'),'batch')
  assert.equal(run('f'),'favourites')
  assert.equal(run('r'),'recent')
  assert.equal(run('o'),'open')
  for(const extra of [{altKey:true},{metaKey:true},{ctrlKey:true},{isComposing:true},{defaultPrevented:true},{target:{closest:()=>true}}])assert.equal(run('b',extra),'')
  assert.equal(shortcut({key:'+'},false,true),'in')
  assert.equal(shortcut({key:'?'},false,false),'keys')
})

test('Seven batch operations use independent files with stable, safe names',()=>{
  assert.equal(new Set(operations.map(o=>o[0])).size,7)
  assert.equal(resultName(new File(['A'],'../test:1.pdf',{type:'application/pdf'}),3),'003-_test_1.pdf')
  assert.equal(resultName(new File(['a'],'page.txt',{type:'text/plain'}),8),'008-page.txt')
})

test('A per-file failure leaves successful results and does not block the queue',async()=>{
  let working=0
  const rows=[1,2,3].map(id=>({id,file:id}))
  const finals=[]
  await runQueue(rows,new AbortController().signal,async(file,n)=>{
    assert.equal(working++,0)
    await Promise.resolve()
    working--
    if(file===2)throw Error('This PDF is locked.')
    return {output:n}
  },(id,result)=>{if(result.state!=='running')finals.push([id,result.state,result.output])})
  assert.deepEqual(finals,[[1,'ready',1],[2,'failed',undefined],[3,'ready',3]])
})

test('Cancel skips unfinished entries and retry keeps the original position',async()=>{
  const stop=new AbortController(),seen=[]
  await assert.rejects(runQueue([{id:1},{id:2}],stop.signal,async(_,i)=>{seen.push(i);stop.abort()},()=>{}),{name:'AbortError'})
  assert.deepEqual(seen,[1])
  await runQueue([{id:3,number:3}],new AbortController().signal,async(_,i)=>{seen.push(i);return {}},()=>{})
  assert.deepEqual(seen,[1,3])
})

test('Same-name inputs produce separate, readable results in a ZIP',async()=>{
  const files=['first','second'].map((s,i)=>new File([s],resultName(new File([s],'result.txt',{type:'text/plain'}),i+1)))
  const data=unzipSync(new Uint8Array(await (await imageArchive(files)).arrayBuffer()))
  assert.deepEqual(Object.keys(data),['001-result.txt','002-result.txt'])
  assert.equal(new TextDecoder().decode(data['002-result.txt']),'second')
})

test('Standalone manifest lists locally supplied 192 and 512 pixel app icons',()=>{
  const manifest=JSON.parse(readFileSync('public/app.webmanifest'))
  assert.equal(manifest.scope,'./')
  assert.equal(manifest.start_url,'./')
  assert.equal(manifest.display,'standalone')
  assert.ok(manifest.icons.some(i=>i.purpose==='maskable'))
  for(const icon of manifest.icons){
    const data=readFileSync('public/'+icon.src)
    assert.equal(data.readUInt32BE(16)+'x'+data.readUInt32BE(20),icon.sizes)
  }
})

// Exercise the real service worker listeners in a small in-memory Cache API.
function browser(){
  const root='https://local.test/tools/', handlers={}, entries=new Map(),requests=[]
  const PACKS={app:{list:['index.html','assets/a.js'],revision:'1',size:20},
    ocr:{list:['ocr/hin.gz'],revision:'2',size:5},translate:{list:['models/hi-en/model.onnx'],revision:'3',size:50}}
  const caches={
    async has(name){return entries.has(name)},
    async open(name){
      if(!entries.has(name))entries.set(name,new Map())
      const data=entries.get(name)
      return {match:async u=>data.get(u),put:async(u,r)=>data.set(u,r),keys:async()=>Array.from(data.keys(),url=>({url}))}
    },
    async keys(){return [...entries.keys()]},
    async delete(name){return entries.delete(name)},
    async match(name,opts){return entries.get(opts.cacheName)?.get(name)}
  }
  const self={registration:{scope:root},clients:{claim:async()=>{}},addEventListener:(kind,callback)=>handlers[kind]=callback}
  let online=true
  async function fetch(url){
    requests.push(url)
    if(!online)throw Error('No network')
    return new Response('fixture')
  }
  runInNewContext(readFileSync('scripts/worker-template.js','utf8'),{PACKS,URL,self,caches,fetch})
  async function call(kind,data={}){
    let promise
    handlers[kind]({...data,waitUntil:value=>promise=value,respondWith:value=>promise=value})
    return promise
  }
  async function action(action,pack){
    let value
    await call('message',{ports:[{postMessage:data=>value=data}],data:{type:'pixelforge-offline',action,pack}})
    return value
  }
  return {call,action,entries,root,requests,disable:()=>{online=false}}
}

test('Cache installation saves just the core and optional packs can be saved and removed',async()=>{
  const b=browser()
  await b.call('install')
  assert.equal(b.requests.length,2)
  assert.equal((await b.action('status')).packs.ocr.ready,false)
  assert.equal((await b.action('prepare','ocr')).packs.ocr.ready,true)
  assert.equal((await b.action('remove','ocr')).packs.ocr.ready,false)
  assert.ok((await b.action('prepare','user.pdf')).problem)
  assert.ok((await b.action('remove','app')).problem)
})

test('The app reopens offline without intercepting files, query strings, POST or other sites',async()=>{
  const b=browser()
  await b.call('install')
  b.disable()
  for(const url of [b.root,b.root+'assets/a.js']){
    assert.equal((await b.call('fetch',{request:{url,method:'GET'}})).status,200)
  }
  for(const url of [b.root+'myfile.pdf',b.root+'index.html?q=hello','blob:https://local.test/id','https://x.test/tools/']){
    assert.equal(await b.call('fetch',{request:{url,method:'GET'}}),undefined)
  }
  assert.equal(await b.call('fetch',{request:{url:b.root,method:'POST'}}),undefined)
  assert.equal(b.requests.length,2)
  assert.ok((await b.action('prepare','ocr')).problem)
  assert.equal((await b.action('status')).packs.ocr.ready,false)
})

test('An update clears only stale caches belonging to this PixelForge scope',async()=>{
  const b=browser()
  await b.call('install')
  b.entries.set('other-site',new Map())
  b.entries.set('pixelforge-v8:'+b.root+':app:old',new Map())
  b.entries.set('pixelforge-v8:'+b.root+'another/:app:old',new Map())
  await b.call('activate')
  assert.ok(!b.entries.has('pixelforge-v8:'+b.root+':app:old'))
  assert.ok(b.entries.has('pixelforge-v8:'+b.root+'another/:app:old'))
  assert.equal(b.entries.size,3)
  assert.ok(b.entries.has('other-site'))
  assert.ok((await b.action('status')).packs.app.ready)
})
