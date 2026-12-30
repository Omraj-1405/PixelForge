import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pages, links, pageFor, legacyRoute, supportMessage } from '../src/site/pages.js'
import { catalog, pathFor } from '../src/pro/library.js'
import { blockSize, parts, lengths, modelCache } from '../src/translate/parts.js'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

test('Home, 44 tools, Batch and supporting pages have different paths, titles and descriptions',()=>{
  assert.equal(pages.length,59)
  for(const key of ['path','title','description'])assert.equal(new Set(pages.map(p=>p[key])).size,pages.length)
  for(const page of pages){
    assert.match(page.title,/PixelForge/)
    assert.ok(page.title.length<=64 && page.description.length<=160)
    assert.equal(pageFor(page.path+'/'),page)
  }
  assert.equal(pageFor('/preview'),undefined)
  assert.deepEqual(links.map(x=>x.path),['/about','/privacy','/contact'])
})

test('Every old catalogue bookmark can reach its clean URL',()=>{
  for(const item of catalog){
    const url=pathFor(item)
    assert.equal(legacyRoute('#'+url),url)
    assert.equal(legacyRoute('#'+url+'/'),url)
  }
  assert.equal(legacyRoute('#/'),'/')
  for(const hash of ['#main','#//elsewhere.invalid','#/preview','#/private.pdf','#/contact?name=secret'])assert.equal(legacyRoute(hash),null)
})

test('The support draft starts empty of personal information and accepts only known tool names',()=>{
  assert.match(supportMessage('personal.pdf','Help',''),/General/)
  assert.doesNotMatch(supportMessage('personal.pdf','Help',''),/personal.pdf/)
  assert.equal(supportMessage('Rotate PDF','Help','  Rotate page 2  '),'PixelForge · Help\nTool — Rotate PDF\n\nRotate page 2')
  const source=readFileSync('src/site/SitePage.jsx','utf8')
  assert.doesNotMatch(source,/localStorage|sessionStorage|fetch\(|<form|sendBeacon|clipboard.read/)
  assert.match(source,/https:\/\/github.com\/Omraj-1405"/)
})

test('Model parts cover both exact lengths and keep every piece below the upload limit',()=>{
  assert.equal(Object.keys(lengths).length,2)
  assert.ok(blockSize<25*1024**2)
  for(const [key,length] of Object.entries(lengths)){
    assert.equal(parts(key).length,Math.ceil(length/blockSize))
    assert.equal(new Set(parts(key)).size,parts(key).length)
  }
  assert.deepEqual(parts('config.json'),['config.json'])
})

test('The read-only model loader ignores unknown destinations and rejects partial data',async()=>{
  const root='https://sample.test/models/hi-en/'
  const cache=modelCache(root,async url=>{
    assert.ok(url.startsWith(root))
    return new Response('incomplete')
  })
  const name=Object.keys(lengths)[0]
  for(const url of [root+'config.json',root+name+'?q=1','https://other.test/'+name])assert.equal(await cache.match(url),undefined)
  await assert.rejects(cache.match(root+name),/Incomplete/)
})

test('Offline installation requests public URLs without HTML redirects and keeps the exact scope',async()=>{
  const calls=[],handlers={},files=new Map(),scope='https://sample.test/pdf/'
  const worker=readFileSync('scripts/worker-template.js','utf8')
  const PACKS={app:{list:['index.html','contact.html','organise/rotate.html'],revision:'launch'}}
  const caches={has:async()=>true,open:async()=>({match:async u=>files.get(u),put:async (u,r)=>files.set(u,r),keys:async()=>[...files.keys()].map(url=>({url}))}),match:async u=>files.get(u)}
  const self={registration:{scope},addEventListener:(key,fn)=>handlers[key]=fn}
  const fetch=async u=>{calls.push(u);return new Response('offline page',{headers:{'Content-Type':'text/html'}})}
  runInNewContext(worker,{PACKS,caches,self,URL,fetch})
  let done
  handlers.install({waitUntil:p=>done=p})
  await done
  assert.deepEqual(calls,[scope,scope+'contact',scope+'organise/rotate'])
  for(const path of ['','contact','organise/rotate']){
    let response
    handlers.fetch({request:{method:'GET',url:scope+path},respondWith:p=>response=p})
    assert.equal(await (await response).text(),'offline page')
  }
  assert.equal(calls.length,3)
})
