import React,{createContext,useContext,useEffect,useRef,useState} from 'react'
import { Link,useLocation,useNavigate } from 'react-router-dom'
import { previewFile, friendlyError } from '../lib/pdf'
import Icon from '../components/Icon'
import {catalog,currentTool,destinations,pathFor,readBook,saveBook,shortcut,updateBook} from './library'
import Offline,{useOffline} from './Offline'
import {guides} from './guides'

export const Workspace=createContext(null)
export const useWorkspace=()=>useContext(Workspace)

export function useTools({page,setPage,count,setZoom}) {
  const location=useLocation(),navigate=useNavigate()
  const path=location.pathname
  const tool=currentTool(path)
  const [book,changeBook]=useState(readBook)
  const [stored,store]=useState(true)
  const [dialog,show]=useState('')
  const [sent,setSent]=useState(null)
  const offline=useOffline()
  const update=(action,name)=>changeBook(old=>updateBook(old,action,name))

  useEffect(()=>{store(saveBook(book))},[book])
  useEffect(()=>{
    if (tool) update('visit',tool.name)
    show('')
    setSent(old=>old?.path===path?old:null)
  },[path])
  useEffect(()=>()=>{sent?.info?.close().catch(()=>{})},[sent])

  useEffect(()=>{
    function handle(event){
      if(dialog || document.querySelector('dialog[open]')) return
      const key=shortcut(event,path==='/',path==='/preview')
      if(!key) return
      event.preventDefault()
      if(key==='open') document.querySelector('main input[type=file]')?.click()
      else if(key==='batch') navigate('/batch')
      else if(key==='previous') setPage(Math.max(1,page-1))
      else if(key==='next') setPage(Math.min(count,page+1))
      else if(key==='in') setZoom(old=>Math.min(800,old+25))
      else if(key==='out') setZoom(old=>Math.max(25,old-25))
      else if(key==='fit') setZoom(100)
      else show(key)
    }
    window.addEventListener('keydown',handle)
    return ()=>window.removeEventListener('keydown',handle)
  },[dialog,path,page,count])

  function forward(to,payload) {
    // Keep File objects here, never in URLs, history.state or browser storage.
    const target=pathFor(to)
    setSent({...payload,path:target})
    navigate(target)
  }
  return {book,stored,update,dialog,show,tool,offline,forward,incoming:sent?.path===path?sent:null}
}

export function Favourite({tool}) {
  const {book,update}=useWorkspace()
  const on=book.favourites.includes(tool.name)
  const label=(on?'Remove from favourites: ':'Add to favourites: ')+tool.name
  return <button className="pf-star" aria-pressed={on} title={label} aria-label={label}
    onClick={()=>update('star',tool.name)}><Icon name="star" size={18}/></button>
}

export function QuickTools() {
  const {show,book}=useWorkspace()
  return <div className="pf-quick" role="group" aria-label="Workspace tools">
    <Link to="/batch"><Icon name="batch" size={18}/>Batch processing</Link>
    <button onClick={()=>show('favourites')}><Icon name="star" size={17}/>Favourites
      {book.favourites.length>0 && <span>{book.favourites.length}</span>}</button>
    <button onClick={()=>show('recent')}><Icon name="recent" size={17}/>Recent</button>
    <button onClick={()=>show('keys')} className="pf-key-link"><Icon name="keys" size={19}/>Shortcuts</button>
  </div>
}

export function OfflineButton() {
  const {show,offline}=useWorkspace()
  const ready=offline.packs.app?.ready && !offline.problem
  return <button className="pf-offline-button" aria-label="Offline and install" title="Offline and install"
    onClick={()=>{show('offline');offline.act('status')}}>
    <Icon name="offline" size={19}/><span>Offline</span>{ready&&<i/>}
  </button>
}

const titles={offline:'Offline & install',keys:'Keyboard shortcuts',recent:'Recent tools',favourites:'Favourites'}
const keys=[
  ['?','Show shortcuts'],['Esc','Close a panel'],['/','Search tools on Home'],['O','Choose a PDF on Home'],
  ['B','Batch processing on Home'],['F','Favourites on Home'],['R','Recent tools on Home'],
  ['←  →','Previous or next page in the viewer'],['−  +  0','Zoom out, zoom in or fit in the viewer'],
  ['Ctrl Z / Ctrl Shift Z','Undo or redo in the editor']
]

function Panel({title,close,children}) {
  const ref=useRef(null)
  useEffect(()=>{
    const panel=ref.current
    panel.showModal()
    return ()=>panel.close()
  },[])
  return <dialog className="pf-panel" ref={ref} aria-label={title}
    onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}>
    <div className="pf-panel-inside">
      <div className="pf-between"><h2>{title}</h2>
        <button aria-label="Close window" className="icon-button" onClick={close}><Icon name="close"/></button>
      </div>
      {children}
    </div>
  </dialog>
}

export function Panels() {
  const {dialog,show,offline,book,stored,update}=useWorkspace()
  if(!dialog) return null
  const names=book[dialog]
  return <Panel title={titles[dialog]} close={()=>show('')}>
    {dialog==='offline'?<Offline settings={offline}/>:dialog==='keys'?<>
      <div className="pf-keylist">{keys.map(([key,label])=><div key={key}><span>{label}</span><kbd>{key}</kbd></div>)}</div>
      <p>Use Command on Mac. Single-key shortcuts pause while you type.</p>
    </>:<>
      <p>{dialog==='recent'?'Your last eight tools. Only tool names are remembered.':'Use the star on a tool to keep it here.'}</p>
      {!stored && <p role="status">Storage is blocked. Changes last until you reload.</p>}
      {names.length ? <div className="pf-list">{names.map(name=>{
        const tool=catalog.find(t=>t.name===name)
        return <div className="pf-list-row" key={name}>
          <Link to={pathFor(tool)} onClick={()=>show('')}><span className={'tool-icon '+tool.color}><Icon name={tool.icon}/></span>{name}</Link>
          <Favourite tool={tool}/>
        </div>
      })}</div>:<p className="pf-empty">{dialog==='recent'?'Open a tool to start your list.':'No favourites yet.'}</p>}
      {dialog==='recent'&&names.length>0&&<button className="plain" onClick={()=>update('clear')}>Clear recent tools</button>}
    </>}
  </Panel>
}

export function Continue({file,images,original=false,fromBatch=false}) {
  const {forward,tool}=useWorkspace()
  const [open,setOpen]=useState(false)
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const active=useRef(null)
  const kind=images?'images':tool?.icon==='lock'?'locked':'pdf'
  const choices=destinations(tool?.icon,kind)
  const [choice,select]=useState(choices[0].icon)
  useEffect(()=>()=>active.current?.abort(),[])
  if(!file && !images?.length) return null
  function close(){active.current?.abort();active.current=null;setError('');setBusy(false);setOpen(false)}
  async function go() {
    const destination=choices.find(t=>t.icon===choice)
    if(images) return forward(destination,{images})
    if(kind==='locked') return forward(destination,{locked:file})
    const controller=new AbortController()
    active.current=controller
    setBusy(true)
    setError('')
    try {
      const info=await previewFile(file,controller.signal)
      if(controller.signal.aborted) {await info.close();return}
      // The next tool owns a fresh reader. Leaving this preview can close its own.
      active.current=null
      forward(destination,{info})
    } catch(err) {
      if(!controller.signal.aborted) {setError(friendlyError(err,err.message));setBusy(false)}
    }
  }
  return <>
    <button type="button" className="secondary pf-continue" onClick={()=>setOpen(true)}>Continue with another tool<Icon name="arrow" size={17}/></button>
    {open&&<Panel title="Continue with another tool" close={close}>
      <p>{images?'Use all '+images.length+' exported images to create a PDF.':
        kind==='locked'?'This PDF is protected. Open it in Unlock and enter your password again.':
        original?'This result is text. The next tool will open its original PDF.':
        'The next tool will open this result in the same tab.'}</p>
      {original&&tool?.icon==='translate'&&<p>To work with the English PDF instead, close this window and choose Preview PDF.</p>}
      {file&&<div className="pf-filename" dir="auto">{file.name}</div>}
      <p>{fromBatch?'Download the batch first if you need the other files.':'Download any results you want to keep before leaving.'}</p>
      <label className="pf-choice">Next tool
        <select value={choice} disabled={busy} onChange={e=>select(e.target.value)}>
          {choices.map(t=><option key={t.icon} value={t.icon}>{t.name}</option>)}
        </select>
      </label>
      {error&&<p role="alert" className="pf-problem">{error}</p>}
      <button className="primary" onClick={go} disabled={busy}>{busy?'Opening…':'Open '+choices.find(t=>t.icon===choice).name}<Icon name="arrow" size={17}/></button>
    </Panel>}
  </>
}

export function Guide() {
  const {tool}=useWorkspace()
  if(!tool) return null
  const [steps,question,answer]=guides[tool.icon]
  return <aside className="pf-guide glass" aria-label={tool.name+' help'}>
    <div className="pf-between"><h2><Icon name="help" size={20}/>{tool.name}</h2><Favourite tool={tool}/></div>
    <details><summary>How to use</summary><ol>{steps.map(line=><li key={line}>{line}</li>)}</ol></details>
    <details><summary>FAQ · {question}</summary><p>{answer}</p></details>
  </aside>
}
