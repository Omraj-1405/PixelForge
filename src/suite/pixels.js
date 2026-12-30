// Image geometry and metadata are shared by single conversions and workflows.
import {crc32} from './sum.js'
export const formats=['JPEG','PNG','WebP','GIF','BMP','TIFF','AVIF','ICO']
export const mime=fmt=>fmt==='ICO'?'image/x-icon':'image/'+fmt.toLowerCase()
export const imageAccept='.jpg,.jpeg,.png,.webp,.bmp,.gif,.tif,.tiff,.avif,.ico'
export const initial={width:800,height:600,dpi:300,unit:'px',lock:true,format:'JPEG',quality:85,target:0,upper:0,mode:'Exact',angle:90,flipX:false,flipY:false,area:[0,0,1,1],colour:'#ffffff',bg:'Transparent',method:'Portrait AI',tolerance:36,brush:18,marks:[],scale:1,fx:50,fy:50,sheet:'Single',margin:3}
export const pixels=(n,unit,dpi)=>Math.round(n*(unit==='px'?1:dpi/({cm:2.54,mm:25.4,in:1}[unit])))
export function dimensions(o){
 const w=pixels(o.width,o.unit,o.dpi),h=pixels(o.height,o.unit,o.dpi)
 if(![w,h].every(n=>Number.isInteger(n)&&n>=1)||!Number.isFinite(o.dpi)||o.dpi<1||o.dpi>65535)throw Error('Enter positive dimensions and a valid DPI.')
 if(w*h>268435456||Math.max(w,h)>32767)throw Error('This image is too large for a browser canvas. Reduce the dimensions or DPI.')
 return [w,h]
}
export function fitBox(w,h,ratio){
 const a=Math.min(1,h*ratio/w),b=Math.min(1,w/ratio/h)
 return [(1-a)/2,(1-b)/2,a,b]
}
export function render(source,w,h){
 const c=typeof document==='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas')
 c.width=w;c.height=h
 const ctx=c.getContext('2d',{willReadFrequently:true})
 if(!ctx||c.width!==w||c.height!==h)throw new RangeError()
 ctx.imageSmoothingQuality='high'
 if(source)ctx.drawImage(source,0,0,w,h)
 return c
}
export function bmp({width:w,height:h,data}){
 const stride=(w*3+3)&~3,out=new Uint8Array(54+h*stride),v=new DataView(out.buffer)
 out.set([66,77]);for(const [offset,n] of [[2,out.length],[10,54],[14,40],[18,w],[22,h],[34,stride*h]])v.setUint32(offset,n,true)
 v.setUint16(26,1,true);v.setUint16(28,24,true)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const a=4*((h-1-y)*w+x),b=54+stride*y+3*x
  out.set([data[a+2],data[a+1],data[a]],b)
 }
 return out
}
function chunk(tag,data){
 const block=new Uint8Array(data.length+12),view=new DataView(block.buffer)
 view.setUint32(0,data.length);block.set(new TextEncoder().encode(tag),4);block.set(data,8)
 view.setUint32(block.length-4,crc32(block.subarray(4,-4)))
 return block
}
export function density(data,fmt,dpi){
 const bytes=data.slice(),v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 if(fmt==='JPEG'){
   if(v.getUint32(6)===0x4a464946){bytes[13]=1;v.setUint16(14,dpi);v.setUint16(16,dpi);return bytes}
   const out=new Uint8Array(bytes.length+18)
   out.set([255,216,255,224,0,16,74,70,73,70,0,1,1,1,dpi>>8,dpi&255,dpi>>8,dpi&255,0,0])
   out.set(bytes.subarray(2),20);return out
 }
 if(fmt==='PNG'){
   const p=new Uint8Array(9),dv=new DataView(p.buffer);p[8]=1
   for(const i of [0,4])dv.setUint32(i,Math.round(dpi/.0254))
   const b=chunk('pHYs',p),parts=[bytes.subarray(0,33),b]
   for(let i=33;i+12<=bytes.length;){const end=i+12+v.getUint32(i);if(v.getUint32(i+4)!==0x70485973)parts.push(bytes.subarray(i,end));i=end}
   const out=new Uint8Array(parts.reduce((sum,x)=>sum+x.length,0))
   let offset=0;for(const part of parts){out.set(part,offset);offset+=part.length}
   return out
 }
 return bytes
}
// Add standard JPEG comment segments or a private PNG ancillary chunk.
// No fabricated pixels or executable payloads are inserted.
export function grow(data,fmt,kb,mode='Exact',upper=0){
 const goal=Math.round(kb*1024),cap=mode==='Range'?Math.floor(upper*1024):mode==='Exact'?goal:Infinity
 if(!Number.isSafeInteger(goal)||goal<1||cap<goal)throw Error('Check the requested size and upper limit.')
 if(data.length>cap)throw Error('Already larger than the target. Choose a larger value or compress first.')
 if(data.length>=goal)return data
 const jpeg=fmt==='JPEG',minimum=jpeg?4:12
 if(!jpeg&&fmt!=='PNG')throw Error('Choose a JPG or PNG for lossless size adjustment.')
 const length=Math.max(data.length+minimum,goal)
 if(length>cap)throw Error('Choose a target at least '+minimum+' bytes above this file.')
 if(length>536870912)throw Error('Too large for safe in-memory padding on this device.')
 const out=new Uint8Array(length)
 if(jpeg){
   out.set([255,216]);let at=2,left=length-data.length
   while(left){
     let size=Math.min(left,65537)
     if(left-size>0&&left-size<4)size-=4
     out.set([255,254,(size-2)>>8,(size-2)&255],at);at+=size;left-=size
   }
   out.set(data.subarray(2),at)
 }else{
   out.set(data.subarray(0,-12))
   out.set(chunk('pfAd',new Uint8Array(length-data.length-12)),data.length-12)
   out.set(data.subarray(-12),length-12)
 }
 return out
}
// Fill a brush mask in thin rings using neighbouring pixels. This is a local
// estimate, so fine textures and letters may need more than one pass.
export function repair(pixels,mask,w,h){
 let edge=[]
 const neighbours=i=>[i%w===0?-1:i-1,i%w===w-1?-1:i+1,i-w,i+w].filter(j=>j>=0&&j<w*h)
 for(let i=0;i<w*h;i++)if(mask[i]&&neighbours(i).some(j=>!mask[j]))edge.push(i)
 if(!edge.length)throw Error('Brush a small area and leave the surrounding pixels visible.')
 while(edge.length){
   const next=new Set()
   for(const i of edge){
    const near=neighbours(i).filter(j=>!mask[j])
    for(let k=0;k<4;k++)pixels[4*i+k]=near.reduce((s,j)=>s+pixels[4*j+k],0)/near.length
   }
   for(const i of edge)mask[i]=0
   for(const i of edge)for(const j of neighbours(i))if(mask[j])next.add(j)
   edge=[...next]
 }
 return pixels
}
export function maskStroke(ctx,mark,w,h,ink){
 ctx.strokeStyle=ink;ctx.lineWidth=mark.width*w;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath()
 const [x,y]=mark.points[0];ctx.moveTo(x*w,y*h);ctx.lineTo(x*w+.01,y*h)
 for(const [a,b]of mark.points)ctx.lineTo(a*w,b*h)
 ctx.stroke()
}

// A single 32-bit PNG inside the standard ICO directory.
export function iconBytes(png,side){
 const file=new Uint8Array(22+png.length),v=new DataView(file.buffer)
 file.set([0,0,1,0,1,0,side%256,side%256,0,0,1,0,32,0])
 v.setUint32(14,png.length,true);v.setUint32(18,22,true)
 file.set(png,22);return file
}
