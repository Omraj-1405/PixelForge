import React, { useEffect, useReducer, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon'
import Folder from '../components/Folder'
import { Thumbnail } from '../components/PageTiles'
import { PageControl } from '../pages/Preview'
import Result from '../components/Result'
import { previewFile, oneFile } from '../lib/pdf'
import { countLabel, pageList } from '../lib/organise'
import { openPhoto, sampleFiles } from '../convert/jobs'
import { job } from './job'
import { emptyHistory, history, modes, newLayer, normalise, repeat, types } from './layout'
import Paper from './Paper'
import Inspector from './Inspector'

const icons = { highlight:'pen', pen:'edit', replace:'exchange' }
const symbols = {
  shape:'M3 3H14V14H3ZM20 15A5 5 0 1 1 10 15A5 5 0 0 1 20 15',
  link:'M10 14L14 10M7 12L5 14A4 4 0 0 0 11 20L14 17M17 12L19 10A4 4 0 0 0 13 4L10 7',
  cover:'M3 14L14 3L21 10L10 21H9ZM8 9L15 16M10 21H22',
  sign:'M2 17C8 10 13 1 10 3S3 22 9 17L14 12Q12 21 17 16L21 13M3 21H21',
  form:'M4 5H20V21H4ZM9 3H15V7H9ZM8 14L11 17L16 11',
  note:'M4 3H20V15L14 21H4ZM14 21V15H20M8 8H16M8 12H12'
}
function Mark({ kind }) {
  if (!symbols[kind]) return <Icon name={icons[kind] || kind} size={19}/>
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={symbols[kind]}/></svg>
}

function ChangeList({ layers, selected, select, erase }) {
  return <section className="pf-history" aria-label="Applied changes">
    <div className="pf-row"><h2>Changes</h2><span>{layers.length}</span></div>
    {!layers.length && <p>Changes will appear here. Select one to edit it.</p>}
    {[...layers].reverse().map(item=>{
      const detail = item.name || item.asset?.name || item.text || item.header || item.footer
      return <div className="pf-change" key={item.id}>
        <button aria-pressed={selected===item.id} onClick={()=>select(item)}>
          <Mark kind={item.kind}/>
          <span>{types[item.kind]}<small>{repeat(item.kind) ? 'Pages '+item.range : 'Page '+item.page}{detail && ' · '+detail}</small></span>
        </button>
        <button className="icon-button" aria-label={'Delete '+types[item.kind]+' on page '+(item.pages?.[0] || item.page)}
          onClick={()=>erase(item.id)}><Icon name="remove" size={16}/></button>
      </div>
    })}
  </section>
}

function Navigation({ count, page, change, zoom, setZoom, pan, setPan }) {
  return <div className="reader-controls">
    <PageControl {...{page,count,change}}/>
    <span className="zoom-divider"/>
    <div className="reader-group" role="group" aria-label="Zoom controls">
      <button className="icon-button" aria-label="Zoom out" onClick={()=>setZoom(zoom-25)} disabled={zoom<=25}><Icon name="minus"/></button>
      <span className="percentage">{zoom}%</span>
      <button className="icon-button" aria-label="Zoom in" onClick={()=>setZoom(zoom+25)} disabled={zoom>=800}><Icon name="plus"/></button>
      <button className="fit" onClick={()=>setZoom(100)}>Fit</button>
    </div>
    <button className="fit pf-pan" aria-pressed={pan} onClick={()=>setPan(!pan)} title="Scroll without placing edits">{pan?'Resume editing':'Pan'}</button>
  </div>
}

// Only form and replacement changes need a new base page. Draw the rest
// directly on top, so dragging an object never rewrites the PDF.
function useUpdatedPage(info,layers) {
  const [updated,setUpdated]=useState(null)
  const [warning,warn]=useState('')
  const data = JSON.stringify(layers.filter(l=>l.kind==='form' || l.kind==='replace'))
  useEffect(()=>{
    warn('')
    setUpdated(null)
    if (data==='[]') return
    const controller = new AbortController()
    const {signal} = controller
    async function refresh() {
      const bytes = await job({task:'edit',file:info.file,layers:JSON.parse(data)},signal)
      signal.throwIfAborted()
      const file = new File([bytes],info.name,{type:'application/pdf'})
      const doc = await previewFile(file,signal)
      if (!signal.aborted) setUpdated({data,doc})
    }
    refresh().catch(err=>{
      if (!signal.aborted) warn('Could not refresh the page. '+err.message)
    })
    // previewFile also closes its PDF.js reader when this signal is cancelled.
    return ()=>controller.abort()
  },[info,data])
  const ready=updated?.data===data
  return {
    source:ready ? updated.doc : info,
    message:data==='[]' || ready ? '' : warning || 'Refreshing the page…'
  }
}

function Studio({ info, firstPage, firstMode, open, run, busy, clear, status }) {
  const {count,file} = info
  const [page,go] = useState(firstPage)
  const [zoom,setZoom] = useState(100)
  const [pan,setPan] = useState(false)
  const canvas=useRef(null)
  const [settings,setSettings] = useState(()=>newLayer(firstMode,firstPage,count))
  const [selected,setSelected] = useState(null)
  const [showDraft,show] = useState(firstMode!=='highlight')
  const [state,dispatch] = useReducer(history,emptyHistory)
  const [result,setResult] = useState(null)
  const [analysis,setAnalysis] = useState(null)
  const serial = useRef(0), assets = useRef(new Set()), side = useRef(null)
  const mode = settings.kind, special = mode==='form' || mode==='replace'
  const {layers,past,future} = state
  const {source,message} = useUpdatedPage(info,layers)
  const changes=layers.filter(l=>l.kind==='pageAction')
  const omitted=changes.filter(l=>l.omit).map(l=>l.page)
  const action=changes.find(l=>l.page===page)||{id:'page-'+page,page,kind:'pageAction',omit:false,turn:0}
  function changeLayout(update){
    const layer={...action,...update}
    if(!layer.turn&&!layer.omit)dispatch({type:'delete',id:layer.id})
    else dispatch({type:'put',layer})
  }
  const current = layers.find(l=>l.id===selected)
  let draft = null, reason = ''
  if (!special && (mode!=='pen'||selected)) {
    try { draft = normalise(settings,count) }
    catch (err) { reason = err.message }
  }

  useEffect(()=>{
    const urls=assets.current
    return ()=>{ for (const url of urls) URL.revokeObjectURL(url) }
  },[])

  // Inspect a page only when the user needs form fields or editable text.
  useEffect(()=>{
    if (!special) return
    const task = new AbortController()
    setAnalysis(null)
    job({task:'inspect',file,page},task.signal).then(data=>{
      if (!task.signal.aborted) setAnalysis({...data,page})
    }).catch(err=>{ if(!task.signal.aborted) setAnalysis({error:err.message,page}) })
    return ()=>task.abort()
  },[file,page,special])

  function choose(kind,number=page,item=null,visible=true) {
    go(number)
    setPan(false)
    setSelected(item?.id || null)
    setSettings(item ? {...item,page:number} : newLayer(kind,number,count))
    show(visible && (kind!=='highlight' || !!item))
    if (side.current) side.current.scrollTop=0
  }
  function changePage(number) {
    if (number===page) return
    if (selected && !(current?.pages || [current?.page]).includes(number)) {
      choose(mode,number,null,false)
    } else {
      go(number)
      setSettings(s=>({...s,page:number}))
    }
  }
  function select(item) {
    const pages = item.pages || [item.page]
    choose(item.kind,pages.includes(page)?page:pages[0],item)
  }
  function patch(values) {
    setSettings(prev=>({...prev,...values}))
    show(true)
  }
  function reset() { choose(mode,page,null,false) }
  function put(item) {
    const layer = { ...item, id:item.id || 'mark-'+(++serial.current) }
    dispatch({type:'put',layer})
    show(false)
    setSelected(null)
    // Keep the current ink colour and thickness for the next stroke.
    if (selected || !['pen','highlight'].includes(mode)) setSettings(newLayer(mode,page,count))
  }
  function erase(id) {
    dispatch({type:'delete',id})
    if (id===selected) reset()
  }
  function step(type) {
    dispatch({type})
    reset()
  }
  useEffect(()=>{
    function shortcut(e) {
      if (busy || result || e.altKey || !(e.ctrlKey || e.metaKey) || e.target.closest('input,textarea,select,[contenteditable=true]')) return
      const key = e.key.toLowerCase()
      if (key!=='z' && key!=='y') return
      e.preventDefault()
      if (key==='y'||e.shiftKey) { if (future.length) step('redo') }
      else if (past.length) step('undo')
    }
    window.addEventListener('keydown',shortcut)
    return ()=>window.removeEventListener('keydown',shortcut)
  })

  function useFile(image) {
    run('Reading image…',async signal=>{
      const photo = await openPhoto(image,signal)
      if (signal.aborted) { URL.revokeObjectURL(photo.url);return }
      assets.current.add(photo.url)
      patch({asset:{...photo,aspect:photo.width/photo.height}})
    })
  }
  function preview() {
    run('Preparing your PDF…',async (signal,progress)=>{
      const output = await job({task:'edit',file,layers},signal,progress)
      signal.throwIfAborted()
      const name = info.name.replace(/\.pdf$/i,'')+'-edited.pdf'
      const pages = l=>l.pages || [l.page]
      const target = layers.some(l=>pages(l).includes(page)) ? page : pages(layers.at(-1))[0]
      const startPage=Math.min(count-omitted.length,target-omitted.filter(n=>n<target).length)
      setResult({files:[new File([output],name,{type:'application/pdf'})],startPage})
    })
  }
  function confirmLeave() {
    return !layers.length || window.confirm('Leave the editor? Changes will be lost unless you downloaded the result.')
  }
  if (result) return <Result result={result} onEdit={()=>{setResult(null);window.scrollTo(0,0)}}/>
  const live = showDraft ? draft : null
  const hint = pan ? 'Pan mode is on. Scroll freely, then choose Resume editing.' :
    special ? 'Applied fields and text appear here. Check the final PDF in Preview result.' :
    live ? 'Dashed outline = draft. Use '+(selected?'Update':'Add')+' to include it.' :
    mode==='pen'||mode==='highlight' ? 'Drag on the page to mark it. Undo removes the last mark.' :
    repeat(mode) ? 'Choose pages and settings, then add the change.' : 'Tap to position a draft. Drag a change to move it.'
  return <section className="organiser pf-editor" aria-label="PDF editor">
    <div className="reader-links">
      <Link to="/" className="plain back-link" onClick={e=>{if(!confirmLeave())e.preventDefault()}}><Icon name="back" size={17}/>All tools</Link>
      <button className="clear-pdf" disabled={!!busy} onClick={()=>{if(confirmLeave())clear()}}><Icon name="close" size={16}/>Close PDF</button>
    </div>
    {status}
    <div className="pf-window glass" inert={busy ? '' : undefined}>
      <div className="pf-top">
        <div className="document-meta">
          <span className="file-symbol"><Icon name="file" size={22}/></span>
          <div className="min-w-0"><h1 title={info.name} dir="auto">{info.name}</h1>
            <p>{countLabel(count)} · {info.size} · <span aria-live="polite">{countLabel(layers.length,'change')}</span></p></div>
        </div>
        <div className="pf-actions">
          <button title="Undo (Ctrl+Z)" disabled={!past.length} onClick={()=>step('undo')}><Icon name="undo" size={17}/>Undo</button>
          <button title="Redo (Ctrl+Y)" disabled={!future.length} onClick={()=>step('redo')}><Icon name="undo" size={17} className="pf-redo"/>Redo</button>
          <button className="primary" onClick={preview} disabled={!layers.length}><Icon name="eye" size={18}/>Preview result</button>
        </div>
      </div>
      <div className="pf-modes" role="group" aria-label="Editing tools">
        {Object.entries(types).map(([kind,label])=><button key={kind} aria-pressed={mode===kind} onClick={()=>{setPan(false);if(mode!==kind||selected)choose(kind)}}>
          <Mark kind={kind}/>{label}
        </button>)}
      </div>
      <div className="pf-studio">
        <nav className="pf-rail" aria-label="Original pages">
          <h2>Pages</h2>
          {pageList(count).map(n=><button key={n} aria-label={'Show page '+n} aria-current={n===page?'page':undefined}
            onClick={()=>changePage(n)}><Thumbnail source={info} number={n}/>{n}{omitted.includes(n)?' · Removed':changes.find(l=>l.page===n)?.turn?' ↻':''}</button>)}
        </nav>
        <div className="pf-canvas" ref={canvas}>
          <Navigation {...{page,count,zoom,setZoom,pan,setPan}} change={changePage}/>
          <div className="pf-layout"><button disabled={action.omit} onClick={()=>changeLayout({turn:(action.turn+90)%360})}><Icon name="rotate" size={15}/>Rotate page</button>
          <button disabled={!action.omit&&omitted.length>=count-1} onClick={()=>changeLayout({omit:!action.omit})}>{action.omit?'Restore page':'Remove page'}</button>
          <span>{action.omit?'Excluded from output':action.turn?'Output rotation +'+action.turn+'°':'Original orientation'}</span></div>
          <Paper key={page} info={source} runs={mode==='replace'&&analysis?.page===page?analysis.runs:null}
            pickRun={r=>select(layers.find(l=>l.id==='run-'+page+'-'+r.key)||{id:'run-'+page+'-'+r.key,kind:'replace',page,key:r.key})} {...{zoom,layers,settings,selected,mode,pan}} number={page} draft={live}
            onMove={item=>item.id && item.id!==selected ? put(item) : patch(item)}
            onDraw={item=>put(normalise({...item,id:undefined},count))} onSelect={select}/>
          <p className="pf-hint" role="status">{message || hint}</p>
        </div>
        <aside ref={side} aria-label="Options and changes" className="pf-side">
          <Inspector {...{settings,patch,draft,reason,selected,erase,useFile,busy,page,layers,put,count}}
            current={current||settings.key&&settings}
            analysis={analysis?.page===page ? analysis : null} setPage={changePage}
            add={()=>put(draft)} cancelEdit={reset} sample={()=>{if(confirmLeave())open('form')}}/>
          <div className="pf-mobile">
            <button className="secondary" onClick={()=>canvas.current.scrollIntoView({block:'start'})}><Icon name="up" size={16}/>View page</button>
            <button className="primary" disabled={!layers.length} onClick={preview}><Icon name="eye" size={17}/>Preview result</button>
          </div>
          <ChangeList {...{selected,select,erase}} layers={layers.filter(l=>l.kind!=='pageAction')}/>
          {changes.map(l=><button className="plain" key={l.id} onClick={()=>changePage(l.page)}>Page {l.page} · {l.omit?'Removed':l.turn+'°'}</button>)}
        </aside>
      </div>
    </div>
    <p className="reader-hint"><Icon name="shield" size={16}/>Only applied changes are exported. Download your copy before leaving.</p>
  </section>
}

// The original viewer keeps ownership of PDFs opened from the home page.
export default function Editor({tool,initial,initialPage}) {
  const [info,setInfo] = useState(initial)
  const [version,increment] = useReducer(n=>n+1,0)
  const [example,setExample] = useState(false)
  const [drag,setDrag] = useState(false)
  const [busy,setBusy] = useState('')
  const [error,setError] = useState('')
  const picker=useRef(null), task=useRef(null), banner=useRef(null)
  useEffect(()=>()=>{ task.current?.abort() },[])
  useEffect(()=>()=>{ if (info && info!==initial) info.close().catch(()=>{}) },[info,initial])
  useEffect(()=>{ if(error) banner.current?.scrollIntoView({block:'nearest'}) },[error])

  async function run(label,work) {
    if(task.current) return
    const controller = new AbortController()
    task.current = controller
    setBusy(label)
    setError('')
    try { await work(controller.signal,setBusy) }
    catch(err) {
      if(!controller.signal.aborted) setError(err.message || 'Unable to open this file. Try another copy.')
    } finally {
      if(task.current===controller) { task.current=null;setBusy('') }
    }
  }
  function open(source) {
    if (!source?.length) return
    run('Opening PDF…',async signal=>{
      let file
      if (source==='form') file = new File([await job({task:'sample'},signal)],'Workshop registration.pdf',{type:'application/pdf'})
      else if (source==='sample') [file] = await sampleFiles(false,signal)
      else if (source.length===1) file=source[0]
      else throw new Error(oneFile)
      const opened = await previewFile(file,signal)
      signal.throwIfAborted()
      setExample(source==='form')
      setInfo(opened)
      increment()
      window.scrollTo(0,0)
    })
  }
  const status = <>
    {error && <div ref={banner} role="alert" className="notice"><Icon name="alert"/><span>{error}</span>
      <button className="icon-button" aria-label="Dismiss error" onClick={()=>setError('')}><Icon name="close"/></button></div>}
    {busy && <div className="processing glass" role="status"><span className="spinner"/>{busy}
      <button className="secondary" onClick={()=>task.current?.abort()}>Cancel</button></div>}
  </>
  if (info) return <Studio key={version} {...{info,open,run,busy,status}} firstPage={info===initial?initialPage:1}
    firstMode={example?'form':modes[tool.icon]} clear={()=>{setInfo(null);setError('');window.scrollTo(0,0)}}/>
  return <section className="organiser pf-upload" aria-label={tool.name}>
    <div className="reader-links"><Link to="/" className="plain back-link"><Icon name="back" size={17}/>All tools</Link></div>
    <div className="tool-heading">
      <span className={'tool-icon '+tool.color}><Icon name={tool.icon} size={27}/></span>
      <div><h1>{tool.name}</h1><p>Combine edits, review each page and download a new PDF.</p></div>
    </div>
    {status}
    <input type="file" hidden accept="application/pdf,.pdf" ref={picker} aria-label="PDF file" onChange={e=>{
      open([...e.target.files])
      e.target.value=''
    }}/>
    <div inert={busy?'':undefined} className={'tool-workspace'+(drag?' receiving':'')}
      onDragOver={e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();setDrag(true)}}}
      onDragLeave={e=>{if(!(e.relatedTarget instanceof Node)||!e.currentTarget.contains(e.relatedTarget))setDrag(false)}}
      onDrop={e=>{e.preventDefault();setDrag(false);open([...e.dataTransfer.files])}}>
      <div className="drop glass"><div className="drop-body"><div className="prompt">
        <Folder/>
        <div className="prompt-copy"><h2>Drop your PDF here</h2><p>Your PDF stays on this device.</p></div>
        <div className="choices">
          <button className="primary" onClick={()=>picker.current.click()}><Icon name="upload" size={18}/>Choose PDF</button>
          <button className="plain" onClick={()=>open('sample')}>Try a sample</button>
        </div>
      </div></div></div>
      <div className="pf-try glass"><Mark kind="form"/><div><h2>Practise on a form</h2>
        <p>Fill in a workshop registration and add a signature.</p></div>
        <button className="secondary" onClick={()=>open('form')}>Open sample form<Icon name="arrow" size={16}/></button>
      </div>
    </div>
  </section>
}
