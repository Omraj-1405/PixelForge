import React,{useState} from 'react'
import {Pick,Select,Num,Files,useJob,safeName} from './ui'
import {readOffice,breakLines} from './documents'
import {previewFile,formatSize} from '../lib/pdf'
import {readPixels} from '../lib/readPixels'
import {recognizer} from '../special/ocr'
import {pageText} from '../convert/helpers'
import {sampleFiles,raster} from '../convert/jobs'
import Result from '../components/Result'
import {bitmap} from './transform'
import {cameraInfo} from './exif'

function unpack(data,signal){
 signal.throwIfAborted()
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('./docs.worker.js',import.meta.url),{type:'module'})
  const done=(e,out)=>{worker.terminate();signal.removeEventListener('abort',stop);e?reject(e):resolve(out)}
  const stop=()=>done(signal.reason)
  signal.addEventListener('abort',stop,{once:true})
  worker.onmessage=({data})=>done(data.error?Error(data.error):null,data.output)
  worker.onerror=()=>done(Error('The conversion stopped. Check the file size and type.'))
  worker.postMessage(data)
 })
}
async function inspect(file,signal){
 const record={Name:file.name,Size:formatSize(file.size)+' ('+file.size+' bytes)',Type:file.type||'Unknown',Modified:new Date(file.lastModified).toLocaleString()}
 if(/\.pdf$/i.test(file.name)){
   const s=await previewFile(file,signal)
   try{
    const v=(await s.doc.getPage(1)).getViewport({scale:1}),{info}=await s.doc.getMetadata()
    Object.assign(record,{Pages:s.count,'First page':Math.round(v.width*25.4/72)+' × '+Math.round(v.height*25.4/72)+' mm'},Object.fromEntries(Object.entries(info).filter(([,v])=>typeof v==='string')))
   }finally{await s.close()}
 }else if(/\.(png|gif|bmp|webp|jpe?g|avif|tiff?)$/i.test(file.name)){
   const img=await bitmap(file)
   record.Dimensions=img.width+' × '+img.height+' px'
   record.Megapixels=(img.width*img.height/1e6).toFixed(2)
   record.Orientation=img.width===img.height?'Square':img.width>img.height?'Landscape':'Portrait'
   img.close()
   if(/\.(jpe?g|tiff?)$/i.test(file.name))Object.assign(record,cameraInfo(new Uint8Array(await file.slice(0,1024*1024).arrayBuffer())))
 }
 if(crypto.subtle)record['SHA-256']=[...new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('')
 return record
}
async function readWord(file,mode,language,signal,progress){
 const source=await previewFile(file,signal),pages=[],pictures=[]
 let ocr
 try{
  for(let n=1;n<=source.count;n++){
   signal.throwIfAborted()
   const page=await source.doc.getPage(n)
   progress('Reading page '+n+' / '+source.count)
   let text=pageText((await page.getTextContent()).items)
   if(mode==='OCR every page'||(!text.trim()&&mode!=='Page images')){
     ocr??=await recognizer({language,dpi:180,layout:'3'},signal,progress)
     text=(await ocr.read(await readPixels(source.doc,n,180,signal),'OCR · page '+n)).text
   }
   if(mode==='Page images'||mode==='Text and page images'){
    const r=await raster(page,file.name,source.count,{dpi:120,format:'JPG',quality:88},signal)
    pictures.push({width:r.width,height:r.height,bytes:new Uint8Array(await r.file.arrayBuffer())})
   }
   pages.push(mode==='Page images'?'':text)
   page.cleanup()
  }
  return {text:pages.join('\f'),pictures,preview:source.image}
 }finally{ocr?.close();await source.close()}
}

// Use selectable text where possible. Render other scripts with the browser's own fonts.
async function printPDF(rows,grid,opts,signal,progress){
 const {PDFDocument,rgb}=await import('pdf-lib')
 const pdf=await PDFDocument.create(),font=await pdf.embedFont(opts.font)
 const [w,h]=opts.paper==='A4'?[595,842]:opts.paper==='Letter'?[612,792]:[420,595]
 const [width,height]=opts.land?[h,w]:[w,h],m=opts.margin,sz=opts.size,line=sz*1.48
 if(!(sz>=6&&sz<=72&&m>=0&&m<=96))throw Error('Use 6–72 pt text and a margin from 0 to 96 pt.')
 const cols=rows.reduce((n,row)=>Math.max(n,row.length),1),cw=(width-2*m)/cols,g=grid?4:0
 if(cw-2*g<sz*1.2)throw Error('Too many columns to fit. Try landscape, smaller text or fewer columns.')
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 ctx.font=sz+'px sans-serif'
 const measure=t=>{try{return font.widthOfTextAtSize(t,sz)}catch{return ctx.measureText(t).width}}
 let y=m,page=pdf.addPage([width,height])
 for(const [i,row] of rows.entries()){
  signal.throwIfAborted()
  if(i%100===0){progress('Laying out row '+(i+1)+' / '+rows.length);await new Promise(r=>setTimeout(r,0))}
  const data=Array.from({length:cols},(_,c)=>breakLines(row[c]||'',s=>measure(s)<=cw-g*2))
  const n=Math.max(...data.map(a=>a.length))
  for(let k=0;k<n;k++){
   if(y+line+g*2>height-m){page=pdf.addPage([width,height]);y=m}
   for(let j=0;j<cols;j++){
    const x=m+j*cw,t=data[j][k]||'',top=height-y
    if(grid)page.drawRectangle({x,y:top-line-2*g,width:cw,height:line+2*g,borderWidth:.45,borderColor:rgb(.78,.81,.86),color:i===0?rgb(.86,.9,1):i%2?rgb(1,1,1):rgb(.96,.97,.99)})
    if(!t.trim())continue
    try{font.encodeText(t);page.drawText(t,{font,size:sz,x:x+g,y:top-g-sz})}
    catch{
     const c=document.createElement('canvas')
     c.width=Math.ceil((cw-g*2)*3);c.height=Math.ceil(line*3)
     const pen=c.getContext('2d');pen.scale(3,3);pen.font=ctx.font;pen.fillText(t,0,sz*1.12,cw-g*2)
     page.drawImage(await pdf.embedPng(c.toDataURL()),{x:x+g,y:top-g-line,width:cw-2*g,height:line})
    }
   }
   y+=line+2*g
  }
 }
 return pdf.save()
}
const types={docx:'.docx',sheet:'.xlsx,.csv,.tsv',txt:'.txt',word:'.pdf',info:''}
const samples={sheet:'Product,Quantity,Price\nNotebook,3,120\nBlue pen,4,15',txt:'Field notes\n\nThe tide turns at noon. Pack a notebook, water and a camera.'}
export default function Office({id}){
 const word=id==='word',sheet=id==='sheet',info=id==='info'
 const [name,setName]=useState('notes'),[sheets,setSheets]=useState([]),[idx,index]=useState(0),[data,set]=useState({text:''})
 const [mode,choose]=useState('Editable text'),[language,lang]=useState('eng+hin'),[sep,separator]=useState(',')
 const [o,update]=useState({font:'Helvetica',paper:'A4',size:sheet?10:12,margin:36,land:sheet})
 const {busy,run,output,clear,status}=useJob()
 const settings=k=>v=>update({...o,[k]:v})
 const rows=sheets[idx]?.rows||[]
 function load(files){run(async(signal,progress)=>{
   set({text:''});setSheets([]);index(0)
   const [file]=files||(['info','word'].includes(id)?await sampleFiles(false,signal):id==='docx'?[new File([await unpack({type:'word',text:samples.txt},signal)],'example.docx')]:[new File([samples[id]],sheet?'sample.csv':'sample.txt')])
   if(!file.size)throw Error('This file is empty.')
   if(!info&&!types[id].split(',').some(ext=>file.name.toLowerCase().endsWith(ext)))throw Error('Choose a '+types[id]+' file.')
   setName(safeName(file))
   if(info){
    const record=await inspect(file,signal);signal.throwIfAborted()
    return {record,files:[new File([JSON.stringify(record,null,2)],safeName(file)+'-info.json',{type:'application/json'})]}
   }
   if(word){const doc=await readWord(file,mode,language,signal,progress);signal.throwIfAborted();set(doc);return}
   const office=/\.(docx|xlsx)$/i.test(file.name)
   const raw=office?readOffice(await unpack({type:'unpack',bytes:new Uint8Array(await file.arrayBuffer())},signal),id):await file.text()
   signal.throwIfAborted()
   if(sheet){
    const book=office?raw:[{name:file.name,rows:await unpack({type:'csv',text:raw,sep:/\.tsv$/i.test(file.name)?'\t':sep},signal)}]
    if(!book.length)throw Error('No sheets found.')
    setSheets(book)
   }else{
    if(!raw.trim()||/\x00/.test(raw))throw Error('No readable text found. Check that this document contains paragraphs or UTF-8 text.')
    set({text:raw})
   }
 })}
 function save(){run(async(signal,progress)=>{
   if(word)return {files:[new File([await unpack({type:'word',text:data.text,pictures:data.pictures},signal)],name+'.docx',{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})]}
   const bytes=await printPDF(sheet?rows:data.text.split(/\r?\n/).map(t=>[t]),sheet,o,signal,progress)
   return {files:[new File([bytes],name+'.pdf',{type:'application/pdf'})]}
 })}
 if(output&&!word&&!info)return <Result result={output} onEdit={clear}/>
 return <div className="x-stack">
  {word&&<div className="x-row"><Select label="Import as" value={mode} change={v=>{choose(v);clear();set({text:''})}} options={['Editable text','OCR every page','Text and page images','Page images']}/><Select label="OCR for scans" value={language} change={lang} options={[['eng+hin','English + Hindi'],['eng','English'],['hin','Hindi']]}/></div>}
  {sheet&&<Select label="CSV separator on import" value={sep} change={separator} options={[[',','Comma'],[';','Semicolon'],['\t','Tab'],['|','Pipe']]}/>}
  <Pick accept={types[id]} label={types[id]||'Any file · PDF and image details supported'} choose={load} sample={()=>load()} disabled={!!busy}/>
  {status}
  <p className="x-muted">{info?'Only file information and the checksum are exported. Review metadata before sharing.':word?'Scans use local OCR. Check names and numbers. Text reflows and may lose columns, fonts and graphics. Use page images to preserve appearance.':sheet?'Print cached values from one worksheet. Charts, formulas and Excel formatting are not reproduced.':id==='docx'?'Imports paragraph text. Embedded images, styles and page layout are omitted.':'Paste or type text below. Lines outside the standard PDF font are drawn as images.'}</p>
  {output?<section className="glass x-panel">{info&&<dl className="x-data">{Object.entries(output.record).map(([k,v])=><React.Fragment key={k}><dt>{k}</dt><dd>{v}</dd></React.Fragment>)}</dl>}<Files result={output}/><button className="plain" onClick={clear}>Back</button></section>:
  !info&&(id==='txt'||sheets.length>0||data.preview||data.text)&&<div className="glass x-panel x-stack">
   {sheet?<><Select label="Worksheet" value={idx} change={i=>index(+i)} options={sheets.map((s,i)=>[i,s.name])}/><p>{rows.length} rows · Preview of first 20</p><div className="x-scroll"><table><tbody>{rows.slice(0,20).map((r,i)=><tr key={i}>{Array.from(r,(v,c)=><td key={c}>{v}</td>)}</tr>)}</tbody></table></div></>:
   <div className="x-row">{data.preview&&<img className="x-mini" alt="First page" src={data.preview}/>}{(!word||mode!=='Page images')&&<label>Text to export<textarea rows="12" value={data.text} onChange={e=>set({...data,text:e.target.value})}/></label>}</div>}
   {!word&&<div className="x-row"><Select label="Page size" value={o.paper} options={['A4','A5','Letter']} change={settings('paper')}/><Select label="Font" value={o.font} options={['Helvetica','Times-Roman','Courier']} change={settings('font')}/><Num label="Text (pt)" min={6} max={72} value={o.size} change={settings('size')}/><Num label="Margin (pt)" max={96} value={o.margin} change={settings('margin')}/><label><input type="checkbox" checked={o.land} onChange={()=>settings('land')(!o.land)}/> Landscape</label></div>}
   <button className="primary" onClick={save} disabled={!!busy||!(sheet?rows.length:data.text.trim()||data.pictures?.length)}>{word?'Create Word file':'Preview PDF'}</button>
  </div>}
 </div>
}
