import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon'
import Folder from '../components/Folder'
import Result, { Download } from '../components/Result'
import { PageControl, Sheet } from '../pages/Preview'
import { previewFile, locked, friendlyError, oneFile } from '../lib/pdf'
import { countLabel, parseGroups, pageList } from '../lib/organise'
import { extract, job, practice } from './client'
import { ready, plainText } from './language'
import Review from './Review'
import '@fontsource/noto-sans-devanagari/devanagari-400.css'
import './translation.css'

function Options({info,page,setPage,mode,setMode,range,setRange,start}) {
  let numbers=[],issue=''
  try {numbers=range.trim()?parseGroups(range,info.count).flat():pageList(info.count)}
  catch(error) {issue=error.message}
  return <div className="tr-layout tr-setup">
    <div className="reader-card glass tr-book">
      <div className="document-bar"><div className="document-meta">
        <span className="file-symbol"><Icon name="file" size={23}/></span>
        <div className="min-w-0"><h2 dir="auto" title={info.name}>{info.name}</h2>
          <p>{countLabel(info.count)} · {info.size}</p></div>
      </div></div>
      <div className="reader-controls"><PageControl page={page} count={info.count} change={setPage}/></div>
      <Sheet doc={info.doc} page={page} zoom={100}/>
    </div>
    <section className="glass tr-box sec-stack">
      <div className="sec-row"><h2>Reading options</h2><span className="sec-badge">HI → EN</span></div>
      <label>Pages to translate
        <input value={range} onChange={e=>setRange(e.target.value)} placeholder="All pages" aria-invalid={!!issue}
          aria-describedby="tr-help" autoComplete="off" spellCheck={false}/>
      </label>
      <p id="tr-help" className={issue?'sec-warning':''}>{issue || 'Leave blank for all pages or enter a range like 1, 3-5.'}</p>
      {info.count>1 && <div className="sec-row">
        <button className="plain" onClick={()=>setRange(String(page))}>Use page {page}</button>
        <button className="plain" onClick={()=>setRange('')}>All pages</button>
      </div>}
      <label>Read the Hindi
        <select value={mode} onChange={e=>setMode(e.target.value)}>
          <option value="auto">Automatic</option>
          <option value="scan">Always use Hindi OCR</option>
          <option value="text">Selectable text only</option>
        </select>
      </label>
      <p>{mode==='auto'?'Uses the PDF text first. If Hindi is missing or looks broken, it reads the page image with OCR.':
        mode==='scan'?'Read the visible letters on every selected page. Best for upright printed scans or broken fonts.':
        'Skip OCR. Scans without a text layer will need manual entry.'}</p>
      <div className="sec-advice"><p>OPUS-MT runs on this device. Opening the local model uses about 116 MB of files and needs extra memory. Try one page first on a phone.</p></div>
      <button className="primary" disabled={!!issue} onClick={()=>start(numbers)}>
        <Icon name="translate" size={19}/>{issue?'Translate':'Translate '+countLabel(numbers.length)}</button>
    </section>
  </div>
}

export default function Translate({tool,initial,initialPage,requestUnlock}) {
  const [info,setInfo]=useState(initial)
  const [page,setPage]=useState(initialPage || 1)
  const [mode,setMode]=useState('auto')
  const [range,setRange]=useState('')
  const [rows,setRows]=useState([])
  const [result,setResult]=useState(null)
  const [drag,setDrag]=useState(false)
  const [busy,setBusy]=useState('')
  const [error,setError]=useState('')
  const active=useRef(null),owned=useRef(null),pending=useRef(null)
  const picker=useRef(null),banner=useRef(null)
  const base=info?.name.replace(/\.pdf$/i,'')+'-english'
  const textFile=useMemo(()=>ready(rows)?new File([plainText(rows)],base+'.txt',{type:'text/plain;charset=utf-8'}):null,[rows,base])

  function close() {
    owned.current?.close().catch(()=>{})
    owned.current=null
    pending.current=null
  }
  useEffect(()=>()=>{active.current?.abort();close()},[])
  useEffect(()=>{if (busy||error) banner.current?.scrollIntoView({block:'nearest'})},[!!busy,error])

  function reset() {
    close()
    setInfo(null)
    setRows([])
    setRange('')
    setMode('auto')
    setResult(null)
    setError('')
    window.scrollTo(0,0)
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
    try {
      await work(signal,message=>{if(!signal.aborted)setBusy(message)})
    } catch(error) {
      if (!signal.aborted) setError(friendlyError(error,error.message || 'Could not process this PDF. Try another copy.'))
    } finally {
      if (active.current===controller) {active.current=null;setBusy('')}
    }
  }

  function open(input) {
    if (!input?.length) return
    run('Preparing the PDF…',async(signal,progress)=>{
      const files=input==='sample'?[await practice(signal,progress)]:input
      if (files.length!==1) throw new Error(oneFile)
      try {
        const document=await previewFile(files[0],signal)
        if (signal.aborted) {await document.close();return}
        owned.current=document
        setInfo(document)
        setPage(1)
      } catch(error) {
        if (!signal.aborted && error.message===locked) pending.current=files[0]
        throw error
      }
    })
  }

  function start(numbers) {
    run('Reading the source…',async(signal,progress)=>{
      const pages=await extract(info.doc,numbers,mode,signal,progress)
      const output=await job({kind:'translate',rows:pages},signal,progress)
      signal.throwIfAborted()
      setRows(output)
      window.scrollTo(0,0)
    })
  }
  function repeat(row) {
    run('Preparing this page…',async(signal,progress)=>{
      const [output]=await job({kind:'translate',rows:[row]},signal,progress)
      signal.throwIfAborted()
      setRows(rows.map(r=>r.number===row.number?output:r))
    })
  }
  function create() {
    run('Preparing the English PDF…',async(signal,progress)=>{
      const bytes=await job({kind:'pdf',rows},signal,progress)
      signal.throwIfAborted()
      setResult({files:[new File([bytes],base+'.pdf',{type:'application/pdf'})]})
    })
  }

  return <section className="organiser special translation" aria-label={tool.name}>
    <div className="reader-links">
      <Link to="/" className="plain back-link"><Icon name="back" size={17}/>All tools</Link>
      {info && !busy && <button className="clear-pdf" onClick={reset}><Icon name="close" size={17}/>Close PDF</button>}
    </div>
    <div className="tool-heading">
      <span className="tool-icon gold"><Icon name="translate" size={27}/></span>
      <div><h1>Hindi to English</h1><p>Machine translation · Review and correct both languages before you download.</p></div>
    </div>
    <div ref={banner} className="sec-status">
      {busy && <div className="processing glass" role="status"><span className="spinner"/>{busy}
        <button className="secondary" onClick={cancel}>Cancel</button></div>}
      {error && <div role="alert" className="notice"><Icon name="alert"/><span>{error}</span>
        {pending.current && <button className="plain" onClick={()=>requestUnlock(pending.current)}>Unlock PDF</button>}
        <button className="icon-button" aria-label="Dismiss error" onClick={()=>setError('')}><Icon name="close"/></button></div>}
    </div>
    <div className="tool-workspace" inert={busy?'':undefined}>
      <input type="file" hidden accept=".pdf,application/pdf" ref={picker}
        aria-label="PDF file" onChange={e=>{open([...e.target.files]);e.target.value=''}}/>
      {result?<Result result={result} onEdit={()=>{setResult(null);window.scrollTo(0,0)}}>
        <div className="sec-checked tr-row"><div><h2>Machine translation</h2><p>Hindi to English · Check the final text below.</p></div>
          <Download file={textFile}>Download TXT</Download></div></Result>:
      rows.length?<Review sourceFile={info.file} {...{rows,setRows,doc:info.doc,repeat,create,textFile}} again={()=>{setRows([]);setError('')}}/>:
      info?<Options {...{info,page,setPage,mode,setMode,range,setRange,start}}/>:
      <div className={'drop glass'+(drag?' dragging':'')}
        onDragOver={e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();setDrag(true)}}}
        onDragLeave={e=>{if(!(e.relatedTarget instanceof Node)||!e.currentTarget.contains(e.relatedTarget))setDrag(false)}}
        onDrop={e=>{e.preventDefault();setDrag(false);open([...e.dataTransfer.files])}}>
        <div className="drop-body"><div className="prompt">
          <Folder/>
          <div className="prompt-copy"><h2>Drop your PDF here</h2>
            <p>Open a Hindi document or try a two-page scan.</p></div>
          <div className="choices">
            <button className="primary" onClick={()=>picker.current.click()}><Icon name="upload" size={18}/>Choose PDF</button>
            <button className="plain sample" onClick={()=>open('sample')}>Try a sample</button>
          </div>
        </div></div>
        {drag && <div className="drag-label">Release to open</div>}
      </div>}
    </div>
    {!result && <p className="reader-hint"><Icon name="shield" size={16}/>Your PDF and translation stay in this tab. Download your edits before leaving.</p>}
  </section>
}
