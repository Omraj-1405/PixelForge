import React,{useState,useRef,useEffect} from 'react'
import {useSearchParams} from 'react-router-dom'
import {initial,imageAccept,formats,fitBox,maskStroke,pixels,render} from './pixels'
import {bitmap} from './transform'
import {photo,printSheet} from './photoclient'
import {Files,Num,Select,useJob,Pick,bundle,ImageFile} from './ui'
import {Download} from '../components/Result'
import {sampleFiles} from '../convert/jobs'
import {formatSize} from '../lib/pdf'

function Stage({file,id,o,set}){
 const ref=useRef(),action=useRef(),[pic,draw]=useState(null),[problem,warn]=useState('')
 useEffect(()=>{
  let live=true
  draw(null);warn('')
  bitmap(file).then(img=>{
    if(live){
      const k=Math.min(1,1250/Math.max(img.width,img.height))
      draw(render(img,Math.round(img.width*k)||1,Math.round(img.height*k)||1))
    }
    img.close()
  }).catch(e=>live&&warn(e.message))
  return ()=>{live=false}
 },[file])
 useEffect(()=>{
   if(!pic)return
   const c=ref.current,w=c.width=pic.width,h=c.height=pic.height,ctx=c.getContext('2d')
   ctx.drawImage(pic,0,0)
   if(id==='clean')for(const mark of o.marks)maskStroke(ctx,mark,w,h,'#ec337b95')
   if(id==='trim'||id==='passport'){
    let [x,y,a,b]=o.area
    if(id==='passport'){
     const frame=fitBox(w,h,o.width/o.height)
     a=frame[2]/o.scale;b=frame[3]/o.scale;x=(1-a)*o.fx/100;y=(1-b)*o.fy/100
    }
    ctx.fillStyle='#09102390';ctx.beginPath();ctx.rect(0,0,w,h);ctx.rect(x*w,y*h,a*w,b*h);ctx.fill('evenodd')
    ctx.strokeStyle='#fff';ctx.lineWidth=w/270;ctx.strokeRect(x*w,y*h,a*w,b*h)
   }
 },[pic,o,id])
 function point(e){const r=ref.current.getBoundingClientRect();return [Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))]}
 const interactive=id==='trim'||id==='clean'||(id==='background'&&o.method==='Pick colour')
 function start(e){
   if(!interactive||!pic||e.button!==0)return
   const [x,y]=point(e)
   if(id==='background'){set({fx:x*100,fy:y*100});return}
   ref.current.setPointerCapture(e.pointerId)
   action.current={points:[[x,y]],width:o.brush/ref.current.getBoundingClientRect().width,old:o.marks}
   if(id==='clean')move(e)
 }
 function move(e){
  const a=action.current
  if(!a)return
  const [x,y]=point(e),[left,top]=a.points[0]
  if(id==='clean'){
    a.points.push([x,y]);set({marks:[...a.old,{points:[...a.points],width:a.width}]})
  }else if(Math.abs(x-left)>.002&&Math.abs(y-top)>.002)set({area:[Math.min(x,left),Math.min(y,top),Math.abs(x-left),Math.abs(y-top)]})
 }
 return <div className="x-stage">{problem&&<p role="alert">{problem}</p>}
  <canvas ref={ref} style={interactive?{touchAction:'none',cursor:'crosshair'}:{}} aria-label="Source image" onPointerDown={start} onPointerMove={move} onPointerUp={()=>action.current=null} onPointerCancel={()=>action.current=null}/>
 </div>
}

export const portraits=[['India · 35 × 45 mm',35,45],['Square · 2 × 2 in',50.8,50.8],['EU / UK · 35 × 45 mm',35,45],['Canada · 50 × 70 mm',50,70],['China · 33 × 48 mm',33,48],['Custom',35,45]]
export default function Photo({id}){
 const [params]=useSearchParams()
 const [files,load]=useState([]),[index,pick]=useState(0),[size,measure]=useState([1,1])
 const [o,patch]=useState(()=>({...initial,format:['background','trim','turn','clean'].includes(id)?'PNG':'JPEG',target:id==='increase'?150:Number(params.get('kb'))||0,
   ...id==='passport'?{width:35,height:45,unit:'mm',method:'Original',preset:portraits[0][0]}:{},
   ...id==='background'?{fx:1,fy:1}:{},...id==='resize'&&params.has('w')?{width:Number(params.get('w')),height:Number(params.get('h')),lock:false,fit:'Crop'}:{} }))
 const {output,run,clear,status,busy}=useJob()
 const set=value=>{clear();patch(old=>({...old,...value}))}
 const input=files[index],result=output?.files[index]
 const batch=['squeeze','resize','increase','format','turn'].includes(id)
 const resize=id==='resize',portrait=id==='passport',crop=id==='trim'
 function choose(items){
   run(async(signal)=>{
    const all=items||await sampleFiles(true,signal),list=items?all:all.slice(0,1)
    if(list.length>1&&!batch)throw Error('Choose one image at a time.')
    const img=await bitmap(list[0]);signal.throwIfAborted()
    measure([img.width,img.height])
    patch(old=>({...old,marks:[],area:[0,0,1,1],...resize&&!params.has('w')?{width:img.width,height:img.height,unit:'px'}:{}}))
    img.close();load(list);pick(0)
   })
 }
 function make(){run(async(signal,progress)=>{
  const outputs=[]
  for(const [i,file]of files.entries()){
   progress('Processing image '+(i+1)+' of '+files.length+'…')
   const opts={...o}
   if(resize&&o.lock){
     const im=await bitmap(file)
     opts.height=o.width*im.height/im.width
     im.close()
   }
   outputs.push(await photo(file,id,opts,signal))
  }
  const out=await bundle(outputs,signal,progress)
  if(portrait&&o.sheet!=='Single')out.print=await printSheet(outputs[0],o)
  return out
 })}
 const slider=(key,title,min,max,step=1)=><label>{title} · {o[key]}<input type="range" min={min} max={max} step={step} value={o[key]} onChange={e=>set({[key]:Number(e.target.value)})}/></label>
 const select=(key,label,options)=><Select {...{label,options}} value={o[key]} change={val=>set({[key]:val})}/>
 const dim=(key,label)=><Num label={label} value={o[key]} change={v=>{
   const other=key==='width'?'height':'width'
   set({[key]:v,...resize&&o.lock?{[other]:Number((v*(key==='width'?size[1]/size[0]:size[0]/size[1])).toFixed(3))}:{}})
 }}/>
 return <>
 <Pick choose={choose} disabled={!!busy} multiple={batch} label={id==='increase'?'JPEG or PNG':'JPG, PNG, WebP, GIF, BMP, TIFF, AVIF or ICO'} accept={id==='increase'?'.jpg,.jpeg,.png':imageAccept} sample={()=>choose()}/>
 {status}
 {input&&<div className="x-columns"><div className="x-panel glass x-stack">
   <div className="x-row"><strong>{input.name}</strong><small>{formatSize(input.size)}</small></div>
   {files.length>1&&<Select label="Preview image" options={files.map((f,i)=>[i,f.name])} change={v=>pick(+v)} value={index}/>}
   <Stage {...{file:input,o,set,id}}/>
   {id==='clean'&&<p>Paint over a small mark you own. The brush estimates missing colour from surrounding pixels. Keep the original.</p>}
   {crop&&<p>Drag across the image or set each edge. A new selection replaces the previous one.</p>}
   {result&&<><div className="x-row"><h2>Result</h2><strong>{formatSize(input.size)} → {formatSize(result.size)}</strong></div>
     <div className="x-stage"><ImageFile file={result} alt="Processed image" onLoad={e=>e.target.nextElementSibling.textContent=e.target.naturalWidth+' × '+e.target.naturalHeight+' px'} onError={e=>e.target.nextElementSibling.textContent='This format requires a compatible image viewer.'}/><small/></div>
     <Files result={output}/>{output.print&&<Download file={output.print}>Download print sheet</Download>}</>}
 </div><fieldset disabled={!!busy} className="x-panel glass x-stack">
  <h2>Output settings</h2>
  {portrait&&<>
   <Select label="Photo size" options={portraits.map(p=>p[0])} value={o.preset} change={v=>{const [,width,height]=portraits.find(p=>p[0]===v);set({preset:v,width,height})}}/>
   <p>Check your application’s dimensions and background rules. Framing is manual.</p>
   {slider('scale','Zoom',1,4,.05)}{slider('fx','Horizontal',0,100)}{slider('fy','Vertical',0,100)}
   {select('method','Background',['Original','Portrait AI'])}
   {select('sheet','Print layout',['Single','4 × 6 in','A4'])}
  </>}
  {(resize||portrait)&&<>
    {resize&&select('unit','Units',['px','mm','cm','in'])}
    <div className="x-pair">{dim('width','Width ('+o.unit+')')}{dim('height','Height ('+o.unit+')')}</div>
    {resize&&<label><input type="checkbox" checked={o.lock} onChange={e=>set({lock:e.target.checked,...e.target.checked?{height:+(o.width*size[1]/size[0]).toFixed(3)}:{}})}/> Keep proportions per image</label>}
    {resize&&!o.lock&&select('fit','Fit',['Stretch','Crop'])}
    {resize&&!o.lock&&<small>Crop keeps the subject’s proportions. Stretch fills the frame and may distort the photo.</small>}
    <Num label="Resolution (DPI)" value={o.dpi} change={dpi=>set({dpi})}/>
    <small>{pixels(o.width,o.unit,o.dpi)} × {pixels(o.height,o.unit,o.dpi)} px · JPEG and PNG store DPI</small>
  </>}
  {id==='background'&&<>
    {select('method','Cutout',['Portrait AI','Pick colour'])}
    {o.method==='Pick colour'?<><p>Click a background pixel in the photo.</p>{slider('tolerance','Tolerance',0,240)}<small>Sample at {Math.round(o.fx)}%, {Math.round(o.fy)}%</small></>:<p>For people. WebGL is required. Use Pick colour for objects on a plain background.</p>}
    {select('bg','Replace with',['Transparent','Solid colour'])}
  </>}
  {(portrait||id==='background'&&o.bg==='Solid colour')&&<label>Background colour<input type="color" value={o.colour} onChange={e=>set({colour:e.target.value})}/></label>}
  {crop&&<>
   <div className="x-row">{['Original','1:1','4:3','16:9','3:4','9:16'].map(r=><button key={r} className="secondary" onClick={()=>{const [a,b]=r.split(':');set({area:r==='Original'?[0,0,1,1]:fitBox(...size,a/b)})}}>{r}</button>)}</div>
   <div className="x-pair">{['Left','Top','Width','Height'].map((label,i)=><Num key={i} label={label+' (px)'} value={Math.round(o.area[i]*size[i%2])} change={n=>{const a=[...o.area];a[i]=+n/size[i%2];set({area:a})}}/>)}</div>
  </>}
  {id==='turn'&&<>{slider('angle','Angle in degrees',-180,180)}
    <div className="x-row">{[-90,0,90,180].map(angle=><button className="secondary" key={angle} onClick={()=>set({angle})}>{angle}°</button>)}</div>
    {['X','Y'].map((k,i)=><label key={k}><input type="checkbox" checked={o['flip'+k]} onChange={e=>set({['flip'+k]:e.target.checked})}/>{i?' Flip vertically':' Flip horizontally'}</label>)}
   </>}
  {id==='clean'&&<>{slider('brush','Brush diameter',2,110)}<div className="x-row"><button disabled={!o.marks.length} className="secondary" onClick={()=>set({marks:o.marks.slice(0,-1)})}>Undo stroke</button><button className="secondary" onClick={()=>set({marks:[]})}>Clear</button></div></>}
  {id==='increase'?<>
   {select('mode','Target type',['Exact','Minimum','Range'])}
   <p>Adds image metadata padding. No improvement in resolution. Some sites remove padding.</p>
  </>:!portrait&&id!=='background'&&select('format','Output format',id==='format'?formats:['JPEG','PNG','WebP'])}
  {o.format==='ICO'&&<small>Exports a 256 × 256 icon with transparent margins.</small>}
  {id!=='increase'&&['JPEG','WebP','AVIF'].includes(o.format)&&slider('quality','Quality',1,100)}
  {['increase','squeeze','resize','passport'].includes(id)&&<>
   <Num label={id==='increase'?'Target or minimum KB':'Maximum KB (0 for no target)'} value={o.target} change={target=>set({target})}/>
   {o.mode==='Range'&&<Num label="Maximum KB" value={o.upper} change={upper=>set({upper})}/>}
  </>}
  <small>{id==='squeeze'?'A target may reduce pixel dimensions. ':''}Animated inputs use the first frame. Export may remove original metadata.</small>
  <button className="primary" onClick={make}>Preview {files.length>1?files.length+' results':'result'}</button>
 </fieldset></div>}
 </>
}
