import {asset,siteRoot} from '../site/root'
import React,{useEffect,useRef,useState} from 'react'
import Icon from '../components/Icon'
import {formatSize} from '../lib/pdf'

const labels={app:'PDF workspace',ocr:'English & Hindi OCR',translate:'Hindi to English'}
const running=()=>window.matchMedia('(display-mode: standalone)').matches || !!navigator.standalone
let signup

async function register() {
  if (!import.meta.env.PROD) throw new Error('Use the production build to enable offline storage.')
  if (!window.isSecureContext || !navigator.serviceWorker || !window.caches) {
    throw new Error('Offline storage needs a supported browser on HTTPS or the local server.')
  }
  const sw=await navigator.serviceWorker.register(asset('sw.js'),{scope:siteRoot.href,updateViaCache:'none'})
  if (!sw.active) {
    const first=sw.installing || sw.waiting
    if (first) await new Promise((resolve,reject)=>{
      const check=()=>{
        if(first.state==='activated') resolve()
        else if(first.state==='redundant') reject(new Error('The app could not be cached. Check available space and reload.'))
      }
      first.addEventListener('statechange',check)
      check()
    })
  }
  return navigator.serviceWorker.ready
}

function contact(worker,action,pack,onProgress) {
  return new Promise((resolve,reject)=>{
    const link=new MessageChannel()
    let timer
    function end() {clearTimeout(timer);link.port1.close()}
    function renew(){
      clearTimeout(timer)
      timer=setTimeout(()=>{end();reject(new Error('The cache check timed out. Reconnect and try again.'))},180000)
    }
    link.port1.onmessage=({data})=>{
      if(data.done) {renew(); onProgress(data.done+' of '+data.total);return}
      end()
      if(data.problem) reject(new Error(data.problem))
      else resolve(data.packs)
    }
    renew()
    worker.postMessage({type:'pixelforge-offline',action,pack},[link.port2])
  })
}

export function useOffline() {
  const [state,set]=useState({busy:'status',packs:{},problem:'',update:false})
  const [prompt,remember]=useState(null)
  const [installed,mark]=useState(running)
  const active=useRef(false)
  async function act(action,pack) {
    if(active.current) return
    active.current=true
    set(old=>({...old,busy:pack||'status',progress:'',problem:''}))
    try {
      signup??=register()
      const reg=await signup
      const packs=await contact(reg.active,action,pack,progress=>set(old=>({...old,progress})))
      set({busy:'',packs,problem:'',update:!!reg.waiting})
    } catch(error) {
      signup=null
      const message=error.name==='Error'?error.message:'Offline storage is unavailable. Check your browser settings or open a normal tab.'
      set(old=>({...old,busy:'',problem:message}))
    } finally {active.current=false}
  }
  useEffect(()=>{
    function offer(event){event.preventDefault();remember(event)}
    function done(){mark(true);remember(null)}
    function refresh(){act('status')}
    window.addEventListener('beforeinstallprompt',offer)
    window.addEventListener('appinstalled',done)
    window.addEventListener('online',refresh)
    window.addEventListener('offline',refresh)
    // Give the first paint priority over caching the full workspace.
    const timer=window.setTimeout(refresh,900)
    return ()=>{
      window.clearTimeout(timer)
      window.removeEventListener('beforeinstallprompt',offer)
      window.removeEventListener('appinstalled',done)
      window.removeEventListener('online',refresh)
      window.removeEventListener('offline',refresh)
    }
  },[])
  async function install() {
    try {await prompt.prompt();await prompt.userChoice}
    catch {set(old=>({...old,problem:'Use the install option in your browser menu.'}))}
    finally {remember(null)}
  }
  return {...state,act,prompt,installed,install}
}

export default function Offline({settings}) {
  const {packs,busy,progress,problem,act,prompt,installed,install,update}=settings
  return <div className="pf-offline">
    <p>Save app files in this browser. Your documents, edits and downloads are never added to this cache.</p>
    {Object.entries(packs).map(([id,item])=><div className="pf-pack" key={id}>
      <Icon name={id==='app'?'grid':id} size={21}/>
      <div><strong>{labels[id]}</strong>
        <p>{formatSize(item.size)} · {busy===id?'Working '+(progress||'…'):item.ready?'Ready offline':'Online only'}</p></div>
      {id==='app'&&item.ready ? <Icon name="check" size={21}/>:
        <button className="secondary" disabled={!!busy} aria-label={(item.ready?'Remove ':'Save ')+labels[id]}
          onClick={()=>act(item.ready?'remove':'prepare',id)}>{item.ready?'Remove':'Save'}</button>}
    </div>)}
    <div role="status" className="pf-pack-state">{busy==='status'?'Checking app files…':busy?'Updating saved files…':
      update?'An update is ready. Download your work and close all PixelForge tabs to finish updating.':
      packs.app?.ready?((packs.ocr?.ready&&packs.translate?.ready?'All tools are ready offline.':'For scanned Hindi, save both language packs.')+' Your browser can clear saved files when storage is low.'):''}</div>
    {problem && <p role="alert" className="pf-problem">{problem}</p>}
    {import.meta.env.PROD&&navigator.serviceWorker&&<button className="plain" onClick={()=>act('status')} disabled={!!busy}>Check saved files</button>}
    <h3>{installed?'Running as an app':'Install PixelForge'}</h3>
    {installed?<p>Open PixelForge from your device’s app list.</p>:prompt?
      <button className="primary" onClick={install}><Icon name="download" size={18}/>Install app</button>:
      <p>In a supported browser, use the install option in the browser menu. On iPhone, open Safari, tap Share and choose Add to Home Screen. If prompted, turn on Open as Web App.</p>}
  </div>
}
