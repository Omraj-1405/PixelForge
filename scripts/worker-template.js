// PACKS is generated at build time. Each site path and asset set has its own key.
const scope=self.registration.scope
const prefix='pixelforge-v8:'+scope+':'
// Pages serves /contact for contact.html and redirects /index.html to /.
// Store the public URL, so redirects cannot break the first offline install.
const address=file=>new URL(file==='index.html'?'./':file.replace(/\.html$/,''),scope).href
const keys=Object.keys(PACKS)
const cacheKey=k=>prefix+k+':'+PACKS[k].revision
const known=new Map()
for(const k of keys) for(const file of PACKS[k].list) known.set(address(file),k)

function lookup(request) {
  if (request.method!=='GET') return null
  const url=new URL(request.url)
  if (url.search && request.mode!=='navigate') return null
  url.search=''
  url.hash=''
  const file=url.href===address('preview')?scope:url.href
  return known.has(file)?{file,pack:known.get(file)}:null
}

async function check(pack) {
  if(!await caches.has(cacheKey(pack))) return false
  const cache=await caches.open(cacheKey(pack))
  const stored=new Set((await cache.keys()).map(r=>r.url))
  return PACKS[pack].list.every(f=>stored.has(address(f)))
}
async function status(){
  const result={}
  for(const k of keys) result[k]={ready:await check(k),size:PACKS[k].size}
  return result
}

// Save resources one at a time. A failed request never marks a group ready.
// No user-supplied paths, responses or POST requests can populate this cache.
async function prepare(pack,report) {
  const cache=await caches.open(cacheKey(pack))
  const list=PACKS[pack].list
  for(const [i,name] of list.entries()){
    const url=address(name)
    if(!await cache.match(url)){
      const response=await fetch(url,{cache:'reload',credentials:'omit',redirect:'error'})
      const type=response.headers.get('content-type')||''
      if(!response.ok||response.status!==200||(!name.endsWith('.html')&&type.includes('text/html'))) throw new Error('Unavailable asset')
      await cache.put(url,response)
    }
    report?.(i+1,list.length)
  }
  if(!await check(pack)) throw new Error('Incomplete offline files')
}
self.addEventListener('install',event=>event.waitUntil(prepare('app').then(()=>self.skipWaiting?.())))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keep=new Set(keys.map(cacheKey))
  for(const name of await caches.keys()) {
    if(name.startsWith(prefix)&&!keep.has(name)) await caches.delete(name)
  }
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const entry=lookup(event.request)
  if (!entry) return
  event.respondWith((async()=>{
    let hit
    try {hit=await caches.match(entry.file,{cacheName:cacheKey(entry.pack)})} catch {}
    return hit||fetch(event.request)
  })())
})

const tasks=new Map()
async function handle(data,port){
  const {action,pack}=data
  try {
    if(action!=='status'){
      if(!keys.includes(pack)||!['prepare','remove'].includes(action)||action==='remove'&&pack==='app') throw new Error()
      if(tasks.has(pack)) await tasks.get(pack)
      const task=action==='remove'?caches.delete(cacheKey(pack)):
        prepare(pack,(done,total)=>port.postMessage({done,total}))
      tasks.set(pack,task)
      try {await task} finally {tasks.delete(pack)}
    }
    port.postMessage({packs:await status()})
  } catch(error) {
    port.postMessage({problem:error?.name==='QuotaExceededError'?'Free some browser storage and retry.':'Could not finish. Check your connection and browser storage, then try again.'})
  }
}
self.addEventListener('message',event=>{
  const port=event.ports[0]
  if(port&&event.data?.type==='pixelforge-offline') event.waitUntil(handle(event.data,port))
})
