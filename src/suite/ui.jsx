import React,{useState,useRef,useEffect} from 'react'
import {Download} from '../components/Result'
import {formatSize} from '../lib/pdf'
import {archive} from '../pro/batch'
import Icon from '../components/Icon'

export function useJob(){
 const active=useRef(), [busy,say]=useState(''),[error,fail]=useState(''),[output,show]=useState(null)
 useEffect(()=>()=>active.current?.abort(),[])
 function clear(){active.current?.abort();active.current=null;say('');show(null);fail('')}
 async function run(work){
   if(active.current)return
   clear()
   const job=new AbortController(),signal=job.signal
   active.current=job
   const progress=s=>{if(!signal.aborted)say(s)}
   try{
     progress('Working on your device…')
     const result=await work(signal,progress)
     signal.throwIfAborted()
     if(result)show(result)
   }catch(e){if(!signal.aborted)fail(e instanceof RangeError?'Insufficient memory. Try a smaller file or lower resolution.':e.message||'This file could not be processed. Check its format and try again.')}
   finally{if(active.current===job){active.current=null;say('')}}
 }
 const status=busy?<div className="x-notice" role="status"><i className="spinner"/>{busy}<button className="plain" onClick={clear}>Cancel</button></div>:error?<div role="alert" className="notice">{error}</div>:null
 return {run,clear,fail,busy,error,status,output,show}
}
export function Pick({accept,label,choose,multiple=false,sample,disabled=false}){
 const input=useRef(),[over,set]=useState(false)
 function add(files){set(false);if(!disabled&&files.length)choose([...files])}
 return <div className={'x-drop glass'+(over?' x-over':'')} onDragOver={e=>{e.preventDefault();set(true)}} onDragLeave={()=>set(false)}
  onDrop={e=>{e.preventDefault();add(e.dataTransfer.files)}}>
  <Icon name="upload" size={26}/><div><strong>{multiple?'Drop files here':'Drop a file here'}</strong><p>{label}</p></div>
  <input type="file" hidden ref={input} accept={accept} multiple={multiple} onChange={e=>{add(e.target.files);e.target.value=''}}/>
  <button type="button" className="primary" disabled={disabled} onClick={()=>input.current.click()}>{multiple?'Choose files':'Choose file'}</button>
  {sample&&<button type="button" disabled={disabled} className="plain" onClick={sample}>Try a sample</button>}
 </div>
}
export function Select({label,options,value,change}){
 return <label>{label}<select value={value} onChange={e=>change(e.target.value)}>{options.map(o=>{const [key,title]=Array.isArray(o)?o:[o,o];return <option value={key} key={key}>{title}</option>})}</select></label>
}
export function Num({label,value,change,min=0,max,step='any'}){
 return <label>{label}<input type="number" inputMode="decimal" min={min} max={max} step={step} value={value??''} onChange={e=>change(e.target.value===''?'':Number(e.target.value))}/></label>
}
export function ImageFile({file,alt='Preview',...props}){
 const [url,set]=useState('')
 useEffect(()=>{if(!file)return;const u=URL.createObjectURL(file);set(u);return()=>URL.revokeObjectURL(u)},[file])
 return file&&url?<img alt={alt} src={url} {...props}/>:null
}
export const safeName=f=>f.name.replace(/\.[^.]+$/,'').replace(/[\\/:*?"<>|]/g,'_')||'result'
export async function bundle(files,signal,progress){
 const numbered=files.map((file,i)=>new File([file],(i+1)+'-'+file.name,{type:file.type}))
 return {files,zip:files.length>1?await archive(numbered,signal,progress):null}
}
export function Files({result}){
 return <div className="x-stack">
  {result.zip&&<Download file={result.zip} primary>Download ZIP · {result.files.length} files</Download>}
  {result.files.map((file,i)=><div key={i} className="x-row"><small>{file.name} · {formatSize(file.size)}</small><Download file={file} primary={!result.zip}>Download</Download></div>)}
 </div>
}
