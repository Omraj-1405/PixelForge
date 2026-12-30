import React,{useState,useEffect,useRef} from 'react'
import {fields,payload,matrix} from './qr.js'
import {useJob,Select,Pick,Files,bundle,ImageFile,Num} from './ui'
import {render,imageAccept} from './pixels'
import {bitmap} from './transform'
async function make(text,o,n){
 const rows=matrix(text,o.logo?'H':o.ecc),size=+o.size,border=+o.border
 if(!Number.isInteger(border)||border<0||border>24)throw Error('Use 0 to 24 modules for the margin.')
 const dim=rows.length+border*2
 if(!Number.isInteger(size)||size<dim*2||size>4096)throw Error('Choose an image width between '+dim*2+' and 4096 pixels.')
 if(o.color===o.bg)throw Error('Choose different foreground and background colours.')
 const c=render(null,size,size),ctx=c.getContext('2d'),px=i=>Math.round(i*size/dim)
 ctx.fillStyle=o.bg;ctx.fillRect(0,0,size,size)
 const g=ctx.createLinearGradient(0,0,size,size)
 g.addColorStop(0,o.color);g.addColorStop(1,o.end)
 ctx.fillStyle=o.gradient?g:o.color
 let svg='',logo=''
 rows.forEach((r,y)=>r.forEach((on,x)=>{
   if(!on)return
   const i=x+border,j=y+border,last=rows.length-7
   const finder=(x<7&&y<7)||(x>=last&&y<7)||(x<7&&y>=last)
   const radius=finder?0:o.shape==='Dots'?.5:o.shape==='Rounded'?.25:0
   const w=px(i+1)-px(i),h=px(j+1)-px(j)
   if(radius&&ctx.roundRect){
     ctx.beginPath();ctx.roundRect(px(i),px(j),w,h,radius*Math.min(w,h));ctx.fill()
   }else ctx.fillRect(px(i),px(j),w,h)
   svg+='<rect x="'+i+'" y="'+j+'" width="1" height="1" rx="'+radius+'"/>'
 }))
 if(o.logo){
   const image=await bitmap(o.logo)
   try{
     const k=192/Math.max(image.width,image.height)
     const stamp=render(image,Math.max(1,Math.round(image.width*k)),Math.max(1,Math.round(image.height*k)))
     const s=(rows.length/dim)*.17
     ctx.fillStyle=o.bg;ctx.fillRect(size*(.48-s/2),size*(.48-s/2),size*(s+.04),size*(s+.04))
     const a=stamp.width/192*s,b=stamp.height/192*s
     ctx.drawImage(stamp,size*(1-a)/2,size*(1-b)/2,size*a,size*b)
     logo='<rect x="'+dim*(.48-s/2)+'" y="'+dim*(.48-s/2)+'" width="'+dim*(s+.04)+'" height="'+dim*(s+.04)+'" fill="'+o.bg+'"/><image x="'+dim*(1-a)/2+'" y="'+dim*(1-b)/2+'" width="'+dim*a+'" height="'+dim*b+'" href="'+stamp.toDataURL()+'"/>'
   }finally{image.close()}
 }
 const name='code-'+n
 const gradient='<defs><linearGradient id="ink" x2="1" y2="1"><stop stop-color="'+o.color+'"/><stop offset="1" stop-color="'+o.end+'"/></linearGradient></defs>'
 if(o.fmt==='SVG')return new File(['<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="0 0 '+dim+' '+dim+'">'+gradient+'<rect width="100%" height="100%" fill="'+o.bg+'"/><g fill="'+(o.gradient?'url(#ink)':o.color)+'">'+svg+'</g>'+logo+'</svg>'],name+'.svg',{type:'image/svg+xml'})
 if(o.fmt==='JPG'){
   const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.97))
   if(!b)throw new RangeError()
   return new File([b],name+'.jpg',{type:'image/jpeg'})
 }
 const png=await new Promise(r=>c.toBlob(r))
 if(!png)throw new RangeError()
 if(o.fmt==='PDF'){
   const {PDFDocument}=await import('pdf-lib'),pdf=await PDFDocument.create()
   pdf.addPage([595,842]).drawImage(await pdf.embedPng(await png.arrayBuffer()),{x:118,y:242,width:359,height:359})
   return new File([await pdf.save()],name+'.pdf',{type:'application/pdf'})
 }
 return new File([png],name+'.png',{type:'image/png'})
}
async function scan(image){
 const {default:read}=await import('jsqr')
 const k=Math.min(1,1800/Math.max(image.videoWidth||image.width,image.videoHeight||image.height))
 const w=Math.round((image.videoWidth||image.width)*k),h=Math.round((image.videoHeight||image.height)*k)
 if(!w||!h)return ''
 const c=render(image,w,h)
 return read(c.getContext('2d').getImageData(0,0,w,h).data,w,h)?.data||''
}
export default function QR(){
 const [kind,set]=useState('URL'),[f,field]=useState({}),[o,update]=useState({size:768,shape:'Square',border:4,gradient:false,end:'#693ce1',ecc:'M',color:'#102049',bg:'#ffffff',fmt:'PNG'})
 const [live,preview]=useState(null)
 const [reading,read]=useState(false),video=useRef()
 const {run,clear,busy,output,status}=useJob()
 useEffect(()=>()=>video.current?.srcObject?.getTracks().forEach(t=>t.stop()),[])
 useEffect(()=>{
   preview(null)
   if(reading)return
   let active=true
   const id=setTimeout(async()=>{
    try{
     const text=payload(kind,f).split(kind==='Batch'?/\r?\n/:/\x00/)[0]
     const file=await make(text,{...o,fmt:'PNG',size:480},1)
     if(active)preview(file)
    }catch{/* Incomplete content is validated when Generate is pressed. */}
   },240)
   return ()=>{clearTimeout(id);active=false}
 },[kind,o,f,reading])
 const setProp=k=>v=>{clear();update({...o,[k]:v})},edit=k=>v=>{clear();field({...f,[k]:v})}
 function generate(){run(async(signal,progress)=>{
   const raw=payload(kind,f),values=kind==='Batch'?raw.split(/\r?\n/).filter(x=>x.trim()):[raw],files=[]
   for(const [i,value]of values.entries()){
    signal.throwIfAborted();progress('Creating code '+(i+1)+' of '+values.length)
    files.push(await make(value,o,i+1))
   }
   return {...await bundle(files,signal,progress),preview:o.fmt==='PDF'?await make(values[0],{...o,fmt:'PNG'},1):files[0]}
 })}
 function decode([file]){run(async()=>{
  const img=await bitmap(file)
  try{
   const text=await scan(img)
   if(!text)throw Error('No QR code found. Choose a clear, uncropped image.')
   return {text}
  }finally{img.close()}
 })}
 function camera(){run(async(signal,progress)=>{
   if(!navigator.mediaDevices?.getUserMedia)throw Error('Camera unavailable. Try image upload.')
   let stream
   try{
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
    const stop=()=>stream.getTracks().forEach(t=>t.stop())
    signal.throwIfAborted()
    signal.addEventListener('abort',stop,{once:true})
    const player=video.current;player.srcObject=stream;await player.play()
    progress('Point your camera at a code…')
    while(!signal.aborted&&stream.active){
      const text=await scan(player)
      if(text)return {text}
      await new Promise(r=>setTimeout(r,240))
    }
    throw Error('Camera stopped.')
   }catch(e){throw Error(e.name==='NotAllowedError'?'Camera permission was declined. Upload an image instead.':e.message)}
   finally{stream?.getTracks().forEach(t=>t.stop())}
 })}
 return <div className="x-stack">
  <div className="x-filter">{['Create QR','Read QR'].map((name,i)=><button key={name} aria-pressed={!!i===reading} onClick={()=>{clear();read(!!i)}}>{name}</button>)}</div>
  {reading?<div className="x-stack">
   <Pick label="Image with a QR code" accept={imageAccept} choose={decode} disabled={!!busy}/>
   <button className="secondary" onClick={camera} disabled={!!busy}>Scan using camera</button>
   <video className="x-code" hidden={!busy} ref={video} muted playsInline/>
   {output&&<div className="x-panel glass"><label>Decoded text<textarea rows="5" readOnly value={output.text} onFocus={e=>e.target.select()}/></label><p>Check any address before opening it. Links stay as plain text.</p></div>}
  </div>:<div className="x-split">
   <div className="glass x-panel x-stack">
    <Select label="Type" value={kind} change={v=>{clear();set(v);field({})}} options={Object.keys(fields)}/>
    {fields[kind].map(k=>k==='Security'?<Select key={k} label={k} options={['WPA','WEP','nopass']} value={f[k]||'WPA'} change={edit(k)}/>:<label key={k}>{k}{/line|Message/.test(k)?<textarea rows={4} value={f[k]||''} onChange={e=>edit(k)(e.target.value)}/>:<input type={k==='Password'?'password':['Start','End'].includes(k)?'datetime-local':'text'} autoComplete="off" value={f[k]||''} onChange={e=>edit(k)(e.target.value)}/>}</label>)}
    <div className="x-row"><Select label="Format" value={o.fmt} options={['PNG','JPG','SVG','PDF']} change={setProp('fmt')}/><Num label="Size (px)" value={o.size} change={setProp('size')}/><Select label="Correction" options={['L','M','Q','H']} value={o.ecc} change={setProp('ecc')}/></div>
    <div className="x-row">{['color','bg'].map(k=><label key={k}>{k==='bg'?'Background':'Code colour'}<input type="color" value={o[k]} onChange={e=>setProp(k)(e.target.value)}/></label>)}</div>
    <div className="x-row"><Select label="Module shape" value={o.shape} options={['Square','Rounded','Dots']} change={setProp('shape')}/><Num label="Quiet zone" min={0} max={24} step={1} value={o.border} change={setProp('border')}/></div>
    <div className="x-row"><label><input type="checkbox" checked={o.gradient} onChange={e=>setProp('gradient')(e.target.checked)}/> Gradient</label>{o.gradient&&<label>End colour<input type="color" value={o.end} onChange={e=>setProp('end')(e.target.value)}/></label>}</div>
    <label>Centre logo (optional)<input key={o.logo?.name||'none'} type="file" accept={imageAccept} onChange={e=>setProp('logo')(e.target.files[0])}/></label>
    {o.logo&&<button className="plain" onClick={()=>setProp('logo')(null)}>Remove {o.logo.name} · high correction on</button>}
    <button className="primary" disabled={!!busy} onClick={generate}>Generate QR</button>
   </div>
   <div className="glass x-panel x-stack">
    {output?<><ImageFile className="x-code" file={output.preview} alt="First QR code"/><Files result={output}/></>:<>{live&&<><h2>Live preview</h2><ImageFile file={live} className="x-code" alt="Live preview"/></>}<h2>Before you print</h2><p>Use a dark pattern on a light background. Check the result with a phone. Anyone who scans the code can read the data inside it.</p></>}
   </div>
  </div>}
  {status}
 </div>
}
