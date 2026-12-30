import {readPixels} from '../lib/readPixels.js'
export function trimBox({width:w,height:h,rgba},bottom=1){
 let minX=w,minY=h,maxX=0,maxY=0
 for(let y=0;y<Math.floor(h*bottom);y++)for(let x=0;x<w;x++){
   const pos=4*(y*w+x)
   if(Math.min(rgba[pos],rgba[pos+1],rgba[pos+2])<175){
    minX=Math.min(x,minX);maxX=Math.max(x,maxX);minY=Math.min(y,minY);maxY=Math.max(y,maxY)
   }
 }
 if(maxX-minX<w*.06||maxY-minY<h*.06)return {left:0,right:1,top:0,bottom}
 return {left:Math.max(0,minX/w-.018),right:Math.min(1,maxX/w+.018),top:Math.max(0,minY/h-.015),bottom:Math.min(bottom,maxY/h+.015)}
}
export async function detect(doc,n,market,signal){
 const page=await doc.getPage(n),view=page.getViewport({scale:1}),items=(await page.getTextContent()).items
 let bottom=1
 for(const {str,transform} of items){
  if(!str||!transform||!/(tax\s*invoice|invoice\s*(?:no|number|date)|bill of supply|invoice details)/i.test(str))continue
  const y=view.convertToViewportPoint(transform[4],transform[5])[1]/view.height
  if(y>.29)bottom=Math.min(bottom,y-.024)
 }
 if(bottom===1&&market!=='amazon'&&view.height>view.width*1.22&&items.some(t=>t.str?.toLowerCase().includes(market)))bottom=.52
 return trimBox(await readPixels(doc,n,44,signal),bottom)
}
export async function sortLabels(order,sources,key,signal,progress){
 const by={'SKU':/(?:sku|product code)\s*[:#-]?\s*([\w.-]+)/i,'Order ID':/order\s*(?:id|no|number)?\s*[:#-]?\s*([\w.-]+)/i,'AWB':/(?:awb|tracking|waybill)\s*(?:id|no)?\s*[:#-]?\s*([\w.-]+)/i,'ASIN':/asin\s*[:#-]?\s*([\w.-]+)/i,'PIN code':/\b([1-9]\d{5})\b/}
 if(!by[key])return order
 const codes=new Map()
 for(const {index,number} of order){
   const id=index+'-'+number
   if(codes.has(id))continue
   signal.throwIfAborted();progress('Reading '+key+' on page '+number)
   const p=await sources[index].doc.getPage(number)
   const t=(await p.getTextContent()).items.map(i=>i.str).join(' ')
   codes.set(id,t.match(by[key])?.[1]||'')
 }
 if(![...codes.values()].some(Boolean))throw Error('No readable '+key+' found. Choose file order or use OCR first.')
 const value=o=>codes.get(o.index+'-'+o.number)
 return order.sort((a,b)=>!value(a)-!value(b)||value(a).localeCompare(value(b),'en',{numeric:true}))
}
