import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon'
import Folder from '../components/Folder'
import Result, { Download } from '../components/Result'
import { previewFile, locked, friendlyError, oneFile } from '../lib/pdf'
import { countLabel, moveItem } from '../lib/organise'
import { sampleFiles } from '../convert/jobs'
import { descriptions, defaultOptions, plan } from './settings'
import { examples, exportPDF } from './client'
import Source from './Source'
import Options from './Options'

function Report({result,kind}) {
  const [index,setIndex]=useState(0)
  if (kind!=='ocr') return <div className="sec-checked"><Icon name="check" size={19}/>
    <div><h2>{countLabel(result.total,kind==='crop'?'label':'page')} ready</h2>
      <p>{kind==='crop'?'Check the order, paper size and edges. Print a test at actual size.':'This is an image-only copy. Check small print at high zoom.'}</p>
    </div></div>
  const {readings,text}=result
  const item=readings[index]
  const missed=readings.filter(p=>!p.text)
  return <section className="pf-report">
    <div className="sec-row"><div><h2>Recognised text</h2>
      <p>{readings.length-missed.length} of {readings.length} pages with text · Review before use</p></div>
      <Download file={text}>Download TXT</Download>
    </div>
    {missed.length>0 && <p className="pf-missed">Image only on source {missed.length===1?'page':'pages'} {missed.map(p=>p.number).join(', ')}. No text recognised there.</p>}
    <details className="pf-details">
      <summary>Check recognised text</summary>
      <div className="pf-transcript">
        <select aria-label="Text for source page" value={index} onChange={e=>setIndex(Number(e.target.value))}>
          {readings.map((r,i)=><option key={i} value={i}>Source page {r.number}</option>)}
        </select>
        {item.text && <span>OCR confidence {Math.round(item.confidence)}%</span>}
        <pre dir="auto" tabIndex={0}>{item.text || 'No text was recognised on this page.'}</pre>
      </div>
    </details>
  </section>
}

let fileId=0
export default function Special({tool,initial,initialPage,requestUnlock,market}) {
  const kind=tool.icon, crop=kind==='crop'
  const [sources,setSources]=useState([])
  const [index,setIndex]=useState(0)
  const [page,setPage]=useState(1)
  const [opts,setOpts]=useState(()=>defaultOptions(kind))
  const [result,setResult]=useState(null)
  const [drag,setDrag]=useState(false)
  const [busy,setBusy]=useState('')
  const [error,setError]=useState('')
  const active=useRef(null),owned=useRef(new Set()),pending=useRef(null)
  const picker=useRef(null),banner=useRef(null)
  const info=sources[index]
  const update=changes=>{setOpts(current=>({...current,...changes}));setError('')}
  const choose=i=>{setIndex(i);setPage(1)}
  const add=()=>picker.current.click()
  const move=(from,to)=>{
    const next=moveItem(sources,from,to)
    setIndex(next.indexOf(info))
    setSources(next)
  }

  function close(item) {
    if (owned.current.delete(item)) item.close().catch(()=>{})
  }
  function reset() {
    sources.forEach(close)
    setSources([])
    setResult(null)
    setError('')
    pending.current=null
    choose(0)
    setOpts(defaultOptions(kind))
    window.scrollTo(0,0)
  }
  function discard(i) {
    if (sources.length===1) return reset()
    close(sources[i])
    const next=sources.filter((_,j)=>i!==j)
    if (i===index) choose(Math.min(i,next.length-1))
    else setIndex(next.indexOf(info))
    setSources(next)
    setError('')
  }

  function cancel() {
    active.current?.abort()
    active.current=null
    setBusy('')
  }
  async function run(label,work) {
    if (active.current) return
    const controller=new AbortController()
    const {signal}=controller
    active.current=controller
    pending.current=null
    setBusy(label)
    setError('')
    const progress=message=>{if (!signal.aborted) setBusy(message)}
    try {await work(signal,progress)}
    catch(err) {
      if (!signal.aborted) setError(friendlyError(err,err.message || 'Unable to read the PDF. Try a fresh copy.'))
    } finally {
      if (active.current===controller) {active.current=null;setBusy('')}
    }
  }
  async function practice(signal,progress) {
    if (crop) return examples(signal)
    const files=await sampleFiles(false,signal)
    if (kind==='scan') return files
    // Start OCR practice from a genuine image-only scan.
    const source=await previewFile(files[0],signal)
    try {
      const options={...defaultOptions('scan'),tilt:0,grain:3,grey:false}
      return (await exportPDF('scan',[source],options,signal,progress)).files
    } finally {await source.close().catch(()=>{})}
  }
  function open(input) {
    if (!input?.length) return
    run(input==='sample'?'Preparing the sample…':'Opening on this device…',async(signal,progress)=>{
      const files=input==='sample'?await practice(signal,progress):input
      if (!crop && files.length!==1) throw new Error(oneFile)
      const added=[]
      try {
        for (const file of files) {
          signal.throwIfAborted()
          progress('Opening PDF '+(added.length+1)+' of '+files.length+'…')
          try {
            const original=file===initial?.file
            const source=original?initial:await previewFile(file,signal)
            const item={...source,id:++fileId}
            if (!original) owned.current.add(item)
            added.push(item)
          } catch(err) {
            if (!signal.aborted && err.message===locked) pending.current=file
            throw new Error((files.length>1?file.name+' — ':'')+friendlyError(err,err.message))
          }
        }
        signal.throwIfAborted()
        setSources([...sources,...added])
        if (!sources.length) setPage(files[0]===initial?.file?initialPage:1)
        else choose(sources.length)
      } catch(err) {
        added.forEach(close)
        throw err
      }
    })
  }
  useEffect(()=>{
    if (initial) open([initial.file])
    return ()=>{
      active.current?.abort()
      active.current=null
      owned.current.forEach(close)
    }
  },[initial,kind])
  useEffect(()=>{if (busy||error) banner.current?.scrollIntoView({block:'nearest'})},[!!busy,error])

  let issue='',total=0
  if (info) {
    try {total=plan(kind,sources,opts).length}
    catch(err) {issue=err.message}
  }
  const detectCut=()=>run('Finding label edges…',async signal=>{
    const {detect}=await import('../suite/labels')
    const area=await detect(info.doc,page,market,signal)
    signal.throwIfAborted()
    update({area,grid:'1x1'})
  })
  const submit=()=>run('Preparing pages…',async(signal,progress)=>{
    const output=await exportPDF(kind,sources,opts,signal,progress)
    signal.throwIfAborted()
    setResult(output)
  })

  return <section className="organiser special" aria-label={tool.name}>
    <div className="reader-links">
      <Link to="/" className="plain back-link"><Icon name="back" size={17}/>All tools</Link>
      {info && !busy && <button className="clear-pdf" onClick={reset}><Icon name="close" size={17}/>{crop?'Clear batch':'Close PDF'}</button>}
    </div>
    <div className="tool-heading">
      <span className={'tool-icon '+tool.color}><Icon name={kind} size={27}/></span>
      <div><h1>{tool.name}</h1><p>{descriptions[kind]}</p></div>
    </div>
    <div ref={banner} className="sec-status">
      {busy && <div className="processing glass" role="status"><span className="spinner"/>{busy}
        <button className="secondary" onClick={cancel}>Cancel</button></div>}
      {error && <div role="alert" className="notice"><Icon name="alert"/><span>{error}</span>
        {pending.current && <button className="plain" onClick={()=>requestUnlock(pending.current)}>Unlock PDF</button>}
        <button className="icon-button" aria-label="Dismiss error" onClick={()=>setError('')}><Icon name="close"/></button></div>}
    </div>
    <div className="tool-workspace" inert={busy?'':undefined}>
      <input type="file" hidden accept=".pdf,application/pdf" ref={picker} multiple={crop}
        aria-label={crop?'PDF files':'PDF file'} onChange={e=>{open([...e.target.files]);e.target.value=''}}/>
      {result?<Result result={result} onEdit={()=>{setResult(null);window.scrollTo(0,0)}}>
        <Report {...{result,kind}}/></Result>:info?<>
        {crop&&<div className="x-notice">
          <button className="secondary" onClick={detectCut}>Find label edges</button>
          <span>Use the current page as a template. Check the dashed outline, invoice cut and barcodes on every file.</span>
          {market&&<Link to="/alltools?category=Utilities">Other sellers</Link>}</div>}
        <div className="sec-grid">
          <Source key={info.id} {...{info,kind,opts,page,setPage,update}}/>
          <Options {...{kind,opts,update,total,issue,submit}} batch={{sources,index,choose,discard,add,move}}/>
        </div>
        <p className="reader-hint"><Icon name="shield" size={16}/>Processed in this tab. Your originals stay unchanged.</p>
      </>:<div className={'drop glass'+(drag?' dragging':'')}
        onDragOver={e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();setDrag(true)}}}
        onDragLeave={e=>{if(!(e.relatedTarget instanceof Node)||!e.currentTarget.contains(e.relatedTarget))setDrag(false)}}
        onDrop={e=>{e.preventDefault();setDrag(false);open([...e.dataTransfer.files])}}>
        <div className="drop-body"><div className="prompt">
          <Folder/>
          <div className="prompt-copy"><h2>{crop?'Drop your PDFs here':'Drop your PDF here'}</h2>
            <p>{crop?'Choose one or more shipping PDFs.':kind==='ocr'?'Try an image-only sample or an upright scan.':'Your PDF stays on this device.'}</p></div>
          <div className="choices">
            <button className="primary" onClick={add}><Icon name="upload" size={18}/>{crop?'Choose PDFs':'Choose PDF'}</button>
            <button className="plain sample" onClick={()=>open('sample')}>Try a sample</button>
          </div>
        </div></div>
        {drag && <div className="drag-label">Release to open</div>}
      </div>}
    </div>
  </section>
}
