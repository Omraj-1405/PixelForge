import React, { useEffect, useReducer, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon'
import Folder from '../components/Folder'
import Result from '../components/Result'
import { PageControl, Sheet } from '../pages/Preview'
import { checkFile, friendlyError, formatSize, oneFile, locked, previewFile } from '../lib/pdf'
import { countLabel } from '../lib/organise'
import { sampleFiles } from '../convert/jobs'
import { fileStem } from '../convert/helpers'
import { history, emptyHistory } from '../edit/layout'
import { securityJob, redact } from './client'
import { securityInfo } from './settings'
import { Passwords, Properties, Marks, Checked } from './Controls'
import { RedactionSheet, RedactionControls } from './Redactor'
import './security.css'

function Upload({open,kind}) {
  const picker=useRef(null)
  const [drag,setDrag]=useState(false)
  return <div className={'drop glass'+(drag?' dragging':'')}
    onDragOver={e=>{if (e.dataTransfer.types.includes('Files')) {e.preventDefault();setDrag(true)}}}
    onDragLeave={e=>{if (!(e.relatedTarget instanceof Node)||!e.currentTarget.contains(e.relatedTarget))setDrag(false)}}
    onDrop={e=>{e.preventDefault();setDrag(false);open([...e.dataTransfer.files])}}>
    <input hidden ref={picker} aria-label="PDF file" type="file" accept=".pdf,application/pdf"
      onChange={e=>{open([...e.target.files]);e.target.value=''}}/>
    <div className="drop-body"><div className="prompt">
      <Folder/>
      <div className="prompt-copy"><h2>Drop your PDF here</h2>
        <p>{kind==='unlock'?'Choose a password-protected PDF.':'Your PDF stays on this device.'}</p></div>
      <div className="choices">
        <button className="primary" onClick={()=>picker.current.click()}><Icon name="upload" size={18}/>Choose PDF</button>
        <button className="plain sample" onClick={()=>open('sample')}>Try a sample</button>
      </div>
    </div></div>
    {drag && <div className="drag-label">Release to open</div>}
  </div>
}

function Source({info,kind,page,setPage,zoom,setZoom,mask}) {
  const {name,size,count}=info
  return <div className="reader-card glass sec-original">
    <div className="document-bar"><div className="document-meta">
      <span className="file-symbol"><Icon name="file" size={22}/></span>
      <div className="min-w-0"><h2 title={name} dir="auto">{name}</h2>
        <p>{count ? countLabel(count) : 'Locked PDF'} · {size} · Original</p>
      </div>
    </div></div>
    {kind==='unlock'? <div className="sec-locked">
      <span><Icon name="lock" size={36}/></span><h2>Preview locked</h2>
      <p>Enter the correct password to view the pages.</p>
    </div> : <>
      <div className="reader-controls">
        <PageControl count={count} page={page} change={setPage}/>
        <span className="zoom-divider"/>
        <div className="reader-group" role="group" aria-label="Zoom controls">
          <button className="icon-button" aria-label="Zoom out" disabled={zoom<=25} onClick={()=>setZoom(zoom-25)}><Icon name="minus" size={18}/></button>
          <span className="percentage">{zoom}%</span>
          <button className="icon-button" aria-label="Zoom in" disabled={zoom>=800} onClick={()=>setZoom(zoom+25)}><Icon name="plus" size={18}/></button>
          <button className="fit" onClick={()=>setZoom(100)}>Fit</button>
        </div>
      </div>
      {kind==='redact' ? <RedactionSheet key={page} {...{info,page,zoom,...mask}}/> : <Sheet doc={info.doc} page={page} zoom={zoom}/>}
      {kind==='redact' && <p className="sec-tip" role="status">
        {mask.pan ? 'Pan mode · Scroll to inspect the page.' : 'Drag to mark an area, or use the sliders.'}
        {' · '}{countLabel(mask.marks.filter(m=>m.page===page).length,'area')} on this page
      </p>}
    </>}
  </div>
}

function Workspace({source,kind,run}) {
  const {info,analysis,sample}=source
  const [page,setPage]=useState(source.page)
  const [zoom,setZoom]=useState(100)
  const [fields,setFields]=useState(analysis?.fields)
  const [choices,setChoices]=useState([])
  const [owned,setOwned]=useState(false)
  const [stack,update]=useReducer(history,emptyHistory)
  const [active,setActive]=useState(null)
  const [pan,setPan]=useState(false)
  const [dpi,setDpi]=useState(144)
  const [review,setReview]=useState(false)
  const [result,setResult]=useState(null)
  const serial=useRef(0)
  const marks=stack.layers
  const passwordTool=kind==='lock'||kind==='unlock'
  const propertiesChanged=kind==='metadata' && (analysis.xmp || analysis.extra.length>0 ||
    Object.keys(analysis.fields).some(k=>fields[k]!==analysis.fields[k]))
  const enabled=kind==='metadata'?propertiesChanged:kind==='erase'?owned && choices.length>0:review && marks.length>0
  const [, ,action,suffix]=securityInfo[kind]

  useEffect(()=>()=>{result?.checked.close().catch(()=>{})},[result])
  function dispatch(event) {
    update(event)
    setReview(false)
    if (event.type!=='put') setActive(null)
  }
  function select(id) {
    const target=marks.find(m=>m.id===id)
    if (target) {setPage(target.page);setActive(id);setPan(false)}
  }
  function add(box) {
    const id=++serial.current
    dispatch({type:'put',layer:{...box,id}})
    setActive(id)
    setPan(false)
  }
  const mask={marks,add,select,selected:active,pan}
  function submit(secret={}) {
    run('Preparing your copy…',async(signal,progress)=>{
      const options=kind==='metadata'?{fields}:kind==='erase'?{selected:choices,owned}:secret
      const bytes=kind==='redact' ? await redact(info,marks,dpi,signal,progress)
        : await securityJob(kind,info.file,options,signal)
      signal.throwIfAborted()
      progress('Opening the exact download for review…')
      // A neutral name avoids carrying personal information into redactions.
      const filename=kind==='redact'?'redacted.pdf':kind==='metadata'?'document.pdf':fileStem(info.name)+'-'+suffix+'.pdf'
      const file=new File([bytes],filename,{type:'application/pdf'})
      const checked=await previewFile(file,signal,kind==='lock'?secret.password:undefined)
      signal.throwIfAborted()
      if (info.count && checked.count!==info.count) {
        await checked.close()
        throw new Error('The page count changed unexpectedly. Please try a fresh PDF.')
      }
      const titles={
        lock:'Password protection verified',unlock:'Opening password removed',
        metadata:fields && Object.values(fields).some(Boolean)?'Properties updated':'Document properties cleared',
        redact:countLabel(marks.length,'area')+' redacted',erase:countLabel(choices.length,'watermark')+' removed'
      }
      const pages=kind==='redact'?marks.map(m=>m.page):kind==='erase'?analysis.filter(m=>choices.includes(m.id)).map(m=>m.page):[]
      const startPage=pages.length && !pages.includes(page)?pages[0]:page
      setResult({checked,files:[file],startPage,summary:{title:titles[kind],fields}})
    })
  }

  if (result) return <Result result={result} onEdit={()=>{setResult(null);window.scrollTo(0,0)}}>
    <Checked kind={kind} summary={result.summary}/>
  </Result>
  return <>
    <div className={'sec-grid sec-'+kind}>
      <Source {...{info,kind,page,setPage,zoom,setZoom,mask}}/>
      <aside className="glass sec-card" aria-label="Security options">
        {passwordTool ? <Passwords {...{kind,submit,sample}}/> :
          <div className="sec-stack">
            {kind==='metadata' && <Properties {...{analysis,fields,setFields}}/>}
            {kind==='erase' && <Marks {...{analysis,owned,setOwned,setPage}} selected={choices} setSelected={setChoices}/>}
            {kind==='redact' && <RedactionControls {...{...mask,page,setPan,dispatch,dpi,setDpi,review,setReview}} history={stack}/>}
            {kind==='erase' && !analysis.length ? <Link className="secondary" to="/edit/water">Create a test watermark<Icon name="arrow" size={16}/></Link> :
              <button className="primary" disabled={!enabled} onClick={()=>submit()}><Icon name="eye" size={18}/>{action}</button>}
          </div>}
      </aside>
    </div>
    <p className="reader-hint"><Icon name="shield" size={16}/>Your original stays unchanged. Saving a new PDF can invalidate digital signatures.</p>
  </>
}

export default function Security({tool,initial,initialPage,lockedFile,requestUnlock}) {
  const kind=tool.icon
  const [title,description]=securityInfo[kind]
  const [source,setSource]=useState(null)
  const [busy,setBusy]=useState('')
  const [error,setError]=useState('')
  const active=useRef(null),banner=useRef(null),pending=useRef(null)

  function cancel() {
    active.current?.abort()
    active.current=null
    setBusy('')
  }
  async function run(label,work) {
    if (active.current) return
    const task=new AbortController()
    active.current=task
    setError('')
    setBusy(label)
    try { await work(task.signal,message=>{if (!task.signal.aborted)setBusy(message)}) }
    catch(err) {
      if(!task.signal.aborted) setError(friendlyError(err,err.message || 'Could not process the PDF. Try another copy.'))
    } finally {
      if (active.current===task) {active.current=null;setBusy('')}
    }
  }

  function open(files) {
    if (!files?.length) return
    pending.current=null
    run('Reading your PDF…',async(signal,progress)=>{
      const sample=files==='sample'
      if (!sample && files.length!==1) throw new Error(oneFile)
      let file=sample ? (await sampleFiles(false,signal))[0] : files[0]
      if (sample && (kind==='unlock' || kind==='erase')) {
        progress('Creating a practice PDF…')
        const protect=kind==='unlock'
        // Public demo password for the bundled practice document only.
        const bytes=await securityJob(protect?'lock':'example',file,protect?{password:'coast',confirmation:'coast'}:{},signal)
        file=new File([bytes],protect?'Locked sample.pdf':'Watermarked sample.pdf',{type:'application/pdf'})
      }
      await checkFile(file)
      signal.throwIfAborted()
      if (kind==='unlock') {
        await securityJob('check',file,{},signal)
        signal.throwIfAborted()
        setSource({info:{name:file.name,size:formatSize(file.size),file},sample,page:1})
        return
      }
      let info
      try { info=file===initial?.file ? initial : await previewFile(file,signal) }
      catch (error) {
        if (!signal.aborted && error.message===locked) pending.current=file
        throw error
      }
      try {
        let analysis
        if (kind==='metadata' || kind==='erase') {
          progress(kind==='metadata'?'Reading document properties…':'Checking for separate watermarks…')
          analysis=await securityJob('inspect',file,{kind},signal)
        }
        signal.throwIfAborted()
        setSource({info,sample,analysis,page:info===initial?initialPage:1})
      } catch(err) {
        if (info!==initial) await info.close().catch(()=>{})
        throw err
      }
    })
  }
  const entryFile=kind==='unlock'?lockedFile:initial?.file
  useEffect(()=>{
    if (entryFile) open([entryFile])
    return ()=>{active.current?.abort();active.current=null}
  },[kind,entryFile])
  useEffect(()=>()=>{
    if(source?.info.close && source.info!==initial) source.info.close().catch(()=>{})
  },[source,initial])
  useEffect(()=>{if(error||busy)banner.current?.scrollIntoView({block:'nearest'})},[error,!!busy])

  return <section className="organiser security" aria-label={title}>
    <div className="reader-links">
      <Link to="/" className="plain back-link"><Icon name="back" size={17}/>All tools</Link>
      {source && !busy && <button className="clear-pdf" onClick={()=>{setSource(null);setError('');window.scrollTo(0,0)}}><Icon name="close" size={17}/>Close PDF</button>}
    </div>
    <div className="tool-heading">
      <span className={'tool-icon '+tool.color}><Icon name={kind} size={27}/></span>
      <div><h1>{title}</h1><p>{description}</p></div>
    </div>
    <div ref={banner} className="sec-status">
      {busy && <div className="processing glass" role="status"><span className="spinner"/>{busy}<button onClick={cancel} className="secondary">Cancel</button></div>}
      {error && <div role="alert" className="notice"><Icon name="alert"/><span>{error}</span>
        {error===locked && pending.current && <button className="plain" onClick={()=>requestUnlock(pending.current)}>Unlock PDF</button>}
        <button className="icon-button" aria-label="Dismiss error" onClick={()=>{pending.current=null;setError('')}}><Icon name="close"/></button></div>}
    </div>
    <div className="tool-workspace" inert={busy?'':undefined}>
      {source?<Workspace {...{source,kind,run}}/>:<Upload {...{open,kind}}/>}
    </div>
  </section>
}
