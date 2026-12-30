import React,{useState} from 'react'
import {Pick,Select,Num,useJob,Files,bundle,ImageFile,safeName} from './ui'
import {previewFile} from '../lib/pdf'
import {initialOptions,planJob,moveItem} from '../lib/organise'
import {runJob} from '../lib/runJob'
import {job} from '../edit/job'
import {newLayer} from '../edit/layout'
import {securityJob} from '../security/client'
import {convert,sampleFiles} from '../convert/jobs'
import {defaults,imageKind} from '../convert/helpers'
import {processOne} from '../pro/batch'
import {photo} from './photoclient'
import {imageAccept,initial,formats} from './pixels'
import {lookup} from './catalog'
import Result,{Download} from '../components/Result'

const options={PDF:['compress','rotate','remove','split','extract','water','scan','ocr','lock','unlock','erase','text'],Image:['squeeze','resize','turn','trim','background','grey','format','photo']}
const presets=[['Prepare for sharing','PDF','water','compress'],['Scan to text','PDF','ocr','text'],['Web photo','Image','resize','squeeze'],['Print portraits','Image','background','photo']]
const title=k=>k==='grey'?'Greyscale':lookup(k).name
const step=kind=>({kind,range:'',angle:90,level:'Medium',language:'eng',width:800,height:600,quality:85,target:0,format:kind==='background'?'PNG':'JPEG',text:'DRAFT',opacity:24,left:5,top:5,w:90,h:90})
const allowed=(type,i,steps)=>type==='PDF'||steps.slice(0,i).some(s=>s.kind==='photo')?options.PDF:options.Image
function validate(type,steps){
 if(!Object.hasOwn(options,type)||!Array.isArray(steps)||!steps.length)throw Error('Choose a file type and at least one step.')
 for(const [i,s] of steps.entries()){
  if(!allowed(type,i,steps).includes(s.kind))throw Error('Step '+(i+1)+' does not match its input.')
  if(['lock','text'].includes(s.kind)&&i!==steps.length-1)throw Error('Password protection or text extraction must be last.')
  if(s.kind==='unlock'&&i!==0)throw Error('Unlock must be first.')
 }
}
function recipe(type,steps){
 validate(type,steps)
 return steps.map(s=>{
  const clean=step(s.kind)
  for(const k of Object.keys(clean)){
    if(typeof s[k]!==typeof clean[k])throw Error('Invalid setting in recipe.')
    clean[k]=s[k]
  }
  if(!formats.includes(clean.format)||!['eng','hin','eng+hin'].includes(clean.language)||!['Low','Medium','High'].includes(clean.level))throw Error('Unknown recipe option.')
  return clean
 })
}
async function one(file,s,signal,progress){
 const {kind}=s,pdf=bytes=>[new File([bytes],safeName(file)+'-'+kind+'.pdf',{type:'application/pdf'})]
 if(['lock','unlock','erase'].includes(kind)){
   const opts={password:s.password||'',confirmation:s.confirm||''}
   if(kind==='erase'){
    if(!s.owned)throw Error('Confirm you own this PDF first.')
    const marks=await securityJob('inspect',file,{kind},signal)
    if(!marks.length)throw Error('No removable tagged marks found.')
    opts.owned=true;opts.selected=marks.map(m=>m.id)
   }
   return pdf(await securityJob(kind,file,opts,signal))
 }
 if(['water','split'].includes(kind)){
   const source=await previewFile(file,signal)
   try{
    if(kind==='water'){
     const layer={...newLayer(kind,1,source.count),text:s.text,opacity:s.opacity}
     if(s.range.trim())layer.range=s.range
     return pdf(await job({task:'edit',file,layers:[layer]},signal,progress))
    }
    const opts=initialOptions('split',source.count)
    if(s.range.trim()){opts.mode='ranges';opts.range=s.range}
    return (await runJob([source],planJob('split',[source],opts),signal,(a,b)=>progress('Page '+a+' / '+b))).files
   }finally{await source.close()}
 }
 if(options.Image.includes(kind)){
   return [await photo(file,kind,{...initial,...s,area:[s.left,s.top,s.w,s.h].map(x=>x/100)},signal)]
 }
 if(['extract','remove'].includes(kind)&&!s.range.trim())throw Error('Specify a page range for this step.')
 return [(await processOne(file,1,s,signal,progress)).output]
}
export default function Flow(){
 const [state,set]=useState({type:'PDF',steps:[]}),{type,steps}=state
 const [past,back]=useState([]),[future,ahead]=useState([]),[files,pick]=useState([])
 const {busy,clear,status,run,output}=useJob()
 function change(next,prev=[...past,state],later=[]){
  clear();if(next.type!==type)pick([])
  set(next);back(prev);ahead(later)
 }
 const update=steps=>change({type,steps})
 const add=k=>update([...steps,step(k)])
 const load=([file])=>run(async signal=>{
   let data
   try{data=JSON.parse(await file.text())}catch{throw Error('Choose a valid PixelForge workflow JSON file.')}
   signal.throwIfAborted(); change({type:data.type,steps:recipe(data.type,data.steps)})
 })
 const runAll=()=>run(async(signal,progress)=>{
   recipe(type,steps)
   let current=files
   for(const [i,s]of steps.entries()){
    const msg=t=>progress((i+1)+' / '+steps.length+' · '+title(s.kind)+' · '+t)
    msg('Starting…')
    const next=[]
    if(s.kind==='photo'){
     const inputs=[]
     for(const img of current){
      const file=await photo(img,'format',{...initial,format:'PNG'},signal)
      inputs.push({file,name:file.name,kind:await imageKind(file)})
     }
     next.push(...(await convert('photo',inputs,[],defaults,signal,msg)).files)
    }else for(const file of current){
     signal.throwIfAborted()
     try{next.push(...await one(file,s,signal,msg))}catch(e){throw Error(title(s.kind)+' · '+e.message)}
    }
    current=next
   }
   const pack=await bundle(current,signal,progress)
   if(current[0].type.startsWith('text/'))pack.text=(await current[0].slice(0,2000).text())
   return pack
 })
 let save,problem
 if(steps.length)try{save=new File([JSON.stringify({type,steps:recipe(type,steps)},null,2)],'workflow.json',{type:'application/json'})}catch(e){problem=e.message}
 const choices=allowed(type,steps.length,steps)
 if(output){
  const file=output.files[0]
  if(file.type==='application/pdf'&&steps.at(-1).kind!=='lock')return <Result result={output} onEdit={clear}/>
  return <div className="glass x-panel x-stack">{file.type.startsWith('image/')&&<ImageFile className="x-code" file={file}/>}
  {output.text&&<pre>{output.text}</pre>}<Files result={output}/><button className="plain" onClick={clear}>Edit workflow</button></div>
 }
 return <div className="x-stack">
   <div className="x-filter">{presets.map(([label,type,...list])=><button key={label} onClick={()=>change({type,steps:list.map(step)})}>{label}</button>)}</div>
   <Pick multiple label={type+' files · Processed in order'} accept={type==='PDF'?'.pdf':imageAccept} disabled={!!busy} choose={v=>{clear();pick(v)}} sample={()=>run(async signal=>{const list=await sampleFiles(type==='Image',signal);signal.throwIfAborted();pick(list)})}/>
   {!!files.length&&<p>{files.map(f=>f.name).join(' · ')}</p>}
   {status}
   <div className="x-split" inert={busy?'':undefined}>
   <div className="glass x-panel x-stack">
    <Select label="Start with" options={Object.keys(options)} value={type} change={v=>change({type:v,steps:[]})}/>
    <h2>Add a step</h2>
    <div className="x-filter">{choices.map(k=><button key={k} onClick={()=>add(k)} disabled={['text','lock'].includes(steps.at(-1)?.kind)||k==='unlock'&&steps.length>0}>+ {title(k)}</button>)}</div>
    <Pick label="Open saved workflow (.json)" accept=".json" choose={load}/>
    <p>Saved recipes include settings and watermark text. Passwords, ownership checks and files are excluded.</p>
    {save&&<Download file={save}>Save recipe</Download>}
   </div>
   <div className="x-stack">
    <div className="x-row"><h2>{steps.length} steps</h2><button className="plain" disabled={!past.length} onClick={()=>change(past.at(-1),past.slice(0,-1),[state,...future])}>Undo</button><button className="plain" disabled={!future.length} onClick={()=>change(future[0],[...past,state],future.slice(1))}>Redo</button></div>
    {!steps.length&&<p>Select a template or add a step. Each result goes to the next tool, in order.</p>}
    {steps.map((s,i)=>{
     const patch=k=>v=>update(steps.map((o,j)=>j===i?{...o,[k]:v}:o))
     const select=(k,l,list)=><Select label={l} value={s[k]} change={patch(k)} options={list}/>
     const num=(k,l,min,max)=><Num key={k} label={l} min={min} max={max} value={s[k]} change={patch(k)}/>
     const input=(k,l,t='text')=><label>{l}<input type={t} autoComplete="off" value={s[k]||''} onChange={e=>patch(k)(e.target.value)}/></label>
     const k=s.kind
     return <div key={i} className="glass x-panel x-stack">
      <div className="x-row"><strong>{i+1}. {title(k)}</strong>
       <button className="plain" aria-label="Move earlier" disabled={!i} onClick={()=>update(moveItem(steps,i,i-1))}>↑</button>
       <button className="plain" aria-label="Move later" disabled={i===steps.length-1} onClick={()=>update(moveItem(steps,i,i+1))}>↓</button>
       <button className="plain" onClick={()=>update(steps.filter((_,j)=>j!==i))}>Remove</button></div>
      <div className="x-row">
      {['rotate','turn'].includes(k)&&<Select label="Clockwise" options={[90,180,270]} value={s.angle} change={v=>patch('angle')(+v)}/>}
      {['water','rotate','remove','split','extract'].includes(k)&&input('range',k==='split'?'Ranges (blank splits every page)':'Pages, e.g. 1, 3-5')}
      {k==='compress'&&select('level','Strength',['Low','Medium','High'])}
      {k==='ocr'&&select('language','OCR language',['eng','hin','eng+hin'])}
      {k==='resize'&&<>{num('width','Width (px)',1)}{num('height','Height (px)',1)}</>}
      {k==='trim'&&['left','top','w','h'].map((n,j)=>num(n,['Left %','Top %','Width %','Height %'][j],0,100))}
      {k==='squeeze'&&<>{num('quality','Quality %',1,100)}{num('target','Max KB (0 for auto)',0)}</>}
      {k==='format'&&select('format','Convert to',formats)}
      {k==='water'&&<>{input('text','Watermark')}{num('opacity','Opacity %',1,100)}</>}
      {k==='erase'&&<label><input type="checkbox" checked={!!s.owned} onChange={e=>patch('owned')(e.target.checked)}/> I own these PDFs and want to remove all supported tagged watermarks.</label>}
      {['lock','unlock'].includes(k)&&input('password','Password','password')}
      {k==='lock'&&input('confirm','Repeat password','password')}
      </div>
     </div>
    })}
    {problem&&<p role="alert">{problem}</p>}
    <button className="primary" disabled={!!busy||!files.length||!steps.length||!!problem} onClick={runAll}>Run workflow</button>
   </div></div>
 </div>
}
