import {bitmap,processPhoto} from './transform'
import {render} from './pixels'
import {asset} from '../site/root'

let ready
async function portrait(file,signal){
 const base=asset('portrait/')
 ready??=new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.src=base+'selfie_segmentation.js'
   script.onload=resolve
   script.onerror=()=>{ready=null;reject(Error('The local portrait model could not load. Try colour selection.'))}
   document.head.appendChild(script)
 })
 await ready
 const im=await bitmap(file)
 const model=new window.SelfieSegmentation({locateFile:n=>base+n})
 try{
   signal.throwIfAborted()
   const c=render(null,im.width,im.height),ctx=c.getContext('2d')
   const ratio=Math.min(1,960/Math.max(im.width,im.height))
   const input=render(im,Math.max(1,Math.round(im.width*ratio)),Math.max(1,Math.round(im.height*ratio)))
   let valid=false
   model.setOptions({modelSelection:0,selfieMode:false})
   model.onResults(({segmentationMask})=>{
    ctx.drawImage(segmentationMask,0,0,im.width,im.height)
    ctx.globalCompositeOperation='source-in';ctx.drawImage(im,0,0);valid=true
   })
   await model.send({image:input})
   if(!valid)throw Error()
   return createImageBitmap(c)
 }catch{throw Error('Portrait AI requires WebGL and the local model. Try colour selection or keep the original background.')}
 finally{im.close();await model.close().catch(()=>{})}
}
export async function photo(file,id,opts,signal){
 const cutout=(id==='background'||id==='passport')&&opts.method==='Portrait AI'?await portrait(file,signal):null
 signal.throwIfAborted()
 if(typeof OffscreenCanvas==='undefined')return processPhoto(file,id,opts,cutout)
 return new Promise((resolve,reject)=>{
  const w=new Worker(new URL('./photo.worker.js',import.meta.url),{type:'module'})
  function end(error,out){w.terminate();signal.removeEventListener('abort',cancel);error?reject(error):resolve(out)}
  const cancel=()=>end(signal.reason)
  signal.addEventListener('abort',cancel,{once:true})
  w.onmessage=({data})=>end(data.error?Error(data.error):null,data.file)
  w.onerror=()=>end(Error('The image worker stopped. Try a smaller image or PNG output.'))
  w.postMessage({file,id,opts,cutout},cutout?[cutout]:[])
 })
}
export async function printSheet(file,o){
 const {PDFDocument}=await import('pdf-lib')
 const pdf=await PDFDocument.create(),page=pdf.addPage(o.sheet==='A4'?[595.28,841.89]:[288,432])
 const img=await pdf.embedJpg(await file.arrayBuffer()),width=img.width*72/o.dpi,height=img.height*72/o.dpi
 const gap=6,cols=Math.floor((page.getWidth()-gap)/(width+gap)),rows=Math.floor((page.getHeight()-gap)/(height+gap))
 if(!cols||!rows||cols*rows>2000)throw Error('Choose a photo size that fits the sheet with room for margins.')
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)page.drawImage(img,{x:gap+x*(width+gap),y:gap+y*(height+gap),width,height})
 return new File([await pdf.save()],'photo-sheet.pdf',{type:'application/pdf'})
}
