import React,{useEffect,useRef,useState} from 'react'
import {Link} from 'react-router-dom'
import Icon from '../components/Icon'
import Folder from '../components/Folder'
import {Download} from '../components/Result'
import {PageControl,Sheet} from '../pages/Preview'
import {sampleFiles} from '../convert/jobs'
import {previewFile,formatSize,friendlyError} from '../lib/pdf'
import {countLabel} from '../lib/organise'
import {Continue} from './Workspace'
import {operations,runQueue} from './queue'
import {processOne,archive} from './batch.js'

let next=0
const fresh={kind:'compress',range:'',angle:90,level:'Medium',language:'eng'}
const pending=row=>({file:row.file,id:row.id,state:'pending',message:formatSize(row.file.size)})

function Proof({row}) {
  const [info,set]=useState(null)
  const [error,fail]=useState('')
  const [page,change]=useState(1)
  const file=row.output || row.file
  const isText=file.type.startsWith('text/') && !!row.output
  useEffect(()=>{
    const request=new AbortController()
    async function load() {
      try {
        const value=isText?{text:await file.text()}:await previewFile(file,request.signal)
        if(!request.signal.aborted) set(value)
      } catch(error){if(!request.signal.aborted)fail(friendlyError(error,error.message))}
    }
    load()
    return ()=>request.abort()
  },[file,isText])

  return <section className="glass reader-card pf-proof" aria-label="Batch preview">
    <div className="document-bar">
      <div className="document-meta"><Icon name={isText?'text':'file'}/><div className="min-w-0">
        <h2 dir="auto">{file.name}</h2><p>{row.output?'Result':'Original'} · {formatSize(file.size)}</p>
      </div></div>
      {row.output&&info&&<div className="download-actions">
        <Download file={file} primary>{isText?'Download TXT':'Download PDF'}</Download>
        <Continue file={isText?row.file:file} original={isText} fromBatch/>
      </div>}
    </div>
    {error?<p role="alert" className="notice">{error}</p>:!info?<p className="processing" role="status">Opening preview…</p>:
      isText?<pre className="text-preview" tabIndex={0}>{info.text}</pre>:<>
        <div className="reader-controls"><PageControl {...{page,change,count:info.count}}/></div>
        <Sheet page={page} doc={info.doc} zoom={100}/>
      </>}
  </section>
}

function Settings({value,update}) {
  const {kind}=value
  const range=['rotate','remove','extract'].includes(kind)
  return <>
    <label>Operation
      <select value={kind} onChange={e=>update({...fresh,kind:e.target.value})}>
        {operations.map(([id,name])=><option key={id} value={id}>{name}</option>)}
      </select>
    </label>
    <p>{operations.find(([id])=>id===kind)[2]}</p>
    {kind==='compress'&&<label>Compression
      <select value={value.level} onChange={e=>update({level:e.target.value})}>
        <option>Low</option><option>Medium</option><option>High</option>
      </select>
    </label>}
    {kind==='rotate'&&<label>Rotation
      <select value={value.angle} onChange={e=>update({angle:Number(e.target.value)})}>
        <option value={90}>90° right</option><option value={180}>180°</option><option value={270}>90° left</option>
      </select>
    </label>}
    {range&&<label>Pages in each PDF
      <input autoComplete="off" placeholder={kind==='rotate'?'All pages':'For example 1, 3-5'} value={value.range}
        onChange={e=>update({range:e.target.value})}/>
    </label>}
    {kind==='ocr'&&<label>Printed language
      <select value={value.language} onChange={e=>update({language:e.target.value})}>
        <option value="eng">English</option><option value="hin">Hindi</option><option value="eng+hin">English + Hindi</option>
      </select>
    </label>}
  </>
}

export default function Batch(){
  const [rows,setRows]=useState([])
  const [opts,options]=useState(fresh)
  const [selected,select]=useState(null)
  const [zip,setZip]=useState(null)
  const [busy,setBusy]=useState('')
  const [error,setError]=useState('')
  const [drag,dragging]=useState(false)
  const [finished,finish]=useState(false)
  const input=useRef(null),active=useRef(null),proof=useRef(null)
  const done=rows.filter(r=>r.state==='ready')
  const running=rows.find(r=>r.state==='running')
  const failed=rows.filter(r=>r.state==='failed').length
  const row=rows.find(r=>r.id===selected)
  const missing=['extract','remove'].includes(opts.kind)&&!opts.range.trim()
  useEffect(()=>()=>{active.current?.abort()},[])
  useEffect(()=>{if(row)proof.current?.scrollIntoView({block:'nearest'})},[selected])

  function clear(){
    finish(false)
    setZip(null)
    setError('')
    select(null)
  }
  function add(files){
    if(!files?.length||active.current) return
    clear()
    setRows(old=>[...old.map(pending),...Array.from(files,file=>pending({file,id:++next}))])
  }
  function cancel(){
    active.current?.abort()
    active.current=null
    setRows(old=>old.map(r=>r.state==='running'?{...pending(r),message:'Cancelled'}:r))
    setBusy('')
    setError('Cancelled. Completed files are still available.')
  }
  function patch(id,changes) {
    setRows(old=>old.map(r=>r.id===id?{...r,...changes}:r))
  }
  async function run(kind) {
    if(active.current) return
    const controller=new AbortController()
    const {signal}=controller
    active.current=controller
    setBusy(kind)
    setError('')
    select(null)
    try {
      if(kind==='sample'){
        const [sample]=await sampleFiles(false,signal)
        signal.throwIfAborted()
        setRows([sample,new File([sample],'Second copy.pdf',{type:sample.type})].map(file=>pending({file,id:++next})))
      } else if(kind==='zip'){
        const archiveFile=await archive(done.map(r=>r.output),signal,()=>{})
        signal.throwIfAborted()
        setZip(archiveFile)
      } else {
        setZip(null)
        finish(true)
        await runQueue(rows.map((r,i)=>({...r,number:i+1})).filter(r=>!r.output),signal,
          (file,i,progress)=>processOne(file,i,opts,signal,progress),patch)
      }
    } catch(err){
      if(!signal.aborted)setError(friendlyError(err,err.message))
    } finally {
      if(active.current===controller){active.current=null;setBusy('')}
    }
  }
  const start=()=>input.current.click()
  return <section className="organiser special pf-batch-page" aria-label="Batch processing">
    <div className="reader-links">
      <Link to="/" className="plain back-link"><Icon name="back" size={17}/>All tools</Link>
      {!!rows.length&&!busy&&<button className="clear-pdf" onClick={()=>{clear();setRows([])}}><Icon name="close" size={17}/>Clear batch</button>}
    </div>
    <div className="tool-heading"><span className="tool-icon violet"><Icon name="batch" size={27}/></span>
      <div><h1>Batch processing</h1><p>Apply one operation to several PDFs. Download separate results or one ZIP.</p></div>
    </div>
    <input hidden type="file" multiple ref={input} accept=".pdf,application/pdf" aria-label="Batch PDFs"
      onChange={e=>{add([...e.target.files]);e.target.value=''}}/>
    {error&&<p role="alert" className="notice">{error}</p>}
    {busy&&<div role="status" className="processing glass"><span className="spinner"/>
      {busy==='sample'?'Opening examples…':busy==='zip'?'Packing results…':(done.length+failed)+' of '+rows.length+' checked'+(running?' · '+running.message:'')}
      <button className="secondary" onClick={cancel}>Cancel</button>
    </div>}
    {!rows.length?<div className={'drop glass'+(drag?' dragging':'')}
      onDragOver={e=>{e.preventDefault();dragging(true)}} onDragLeave={()=>dragging(false)}
      onDrop={e=>{e.preventDefault();dragging(false);if(!busy)add([...e.dataTransfer.files])}}>
      <div className="drop-body"><div className="prompt"><Folder/>
        <div className="prompt-copy"><h2>Drop your PDFs here</h2><p>Choose multiple files to process together.</p></div>
        <div className="choices"><button className="primary" disabled={!!busy} onClick={start}><Icon name="upload" size={18}/>Choose PDFs</button>
          <button className="plain sample" disabled={!!busy} onClick={()=>run('sample')}>Try two samples</button>
        </div>
      </div></div>
    </div>:<>
      <div className="sec-grid">
        <section className="glass sec-card sec-stack">
          <div className="pf-between"><h2>{countLabel(rows.length,'file')}</h2>
            {finished?<span className="sec-badge" role="status">{done.length} ready · {failed} failed</span>:
              <button className="plain" onClick={start}>+ Add PDFs</button>}</div>
          <ol className="pf-queue">{rows.map((item,i)=><li key={item.id} data-state={item.state}>
            <span className="pf-number">{item.output?<Icon name="check" size={17}/>:i+1}</span>
            <div><strong dir="auto">{item.file.name}</strong><p>{item.state==='failed'?'Failed · ':''}{item.message}</p></div>
            {!busy&&<div className="pf-queue-actions">
              {item.state!=='failed'&&<button className="plain" aria-label={'Preview '+(item.output?'result ':'file ')+(i+1)}
                onClick={()=>select(item.id)}><Icon name="eye" size={18}/>Preview</button>}
              {!finished&&<button className="icon-button" aria-label={'Remove file '+(i+1)}
                onClick={()=>setRows(rows.filter(r=>r.id!==item.id))}><Icon name="close" size={17}/></button>}
            </div>}
          </li>)}</ol>
        </section>
        <section className="glass sec-card sec-stack">
          {!finished?<><h2>Batch options</h2><Settings value={opts} update={patch=>{options({...opts,...patch});setError('')}}/>
            {missing&&<p>Enter at least one page number.</p>}
            <button className="primary" disabled={missing||!!busy} onClick={()=>run('process')}>Run batch<Icon name="arrow" size={18}/></button></>:
            <><h2>{operations.find(([id])=>id===opts.kind)[1]}</h2>
              <p>Preview a file to download it individually. The ZIP includes successful results only.</p>
              {done.length>0&&(zip?<Download file={zip} primary>Download ZIP · {formatSize(zip.size)}</Download>:
                <button className="primary" disabled={!!busy} onClick={()=>run('zip')}>Prepare ZIP<Icon name="download" size={18}/></button>)}
              {done.length<rows.length&&<button className="secondary" disabled={!!busy} onClick={()=>run('process')}>Retry unfinished files</button>}
              <button className="plain" disabled={!!busy} onClick={()=>{clear();setRows(rows.map(pending))}}>Back to options</button>
            </>}
          <p>Processed one at a time in this tab. Save results before changing the batch.</p>
        </section>
      </div>
      <div ref={proof} className="pf-proof-anchor">{row&&!busy&&<Proof key={row.id} row={row}/>}</div>
    </>}
  </section>
}
