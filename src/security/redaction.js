import { PDFDocument, PDFName, PDFRawStream, decodePDFRawStream } from 'pdf-lib'
import { ToolError } from './password.js'

const name=PDFName.of
const failure=()=>new ToolError('Could not verify a redaction. Check each area and try again.')
export function pixels(box,width,height) {
  const {left,top,right,bottom}=box
  if (![left,top,right,bottom].every(v=>Number.isFinite(v) && v>=0 && v<=1)
    || right<=left || bottom<=top) throw failure()
  // Round outwards and cover one more pixel to avoid a partly covered edge.
  return {
    x:Math.max(0,Math.floor(left*width)-1), y:Math.max(0,Math.floor(top*height)-1),
    endX:Math.min(width,Math.ceil(right*width)+1), endY:Math.min(height,Math.ceil(bottom*height)+1)
  }
}

function maskRows(boxes,width,height,callback) {
  for (const box of boxes) {
    const {x,y,endX,endY}=pixels(box,width,height)
    for (let row=y;row<endY;row++) callback(3*(row*width+x),3*(row*width+endX))
  }
}

export function maskedRGB(rgba,width,height,boxes) {
  if (![width,height].every(v=>Number.isSafeInteger(v)&&v>0) || rgba.length!==4*width*height) throw failure()
  const data=new Uint8Array(3*width*height)
  // Opaque RGB only. Discard alpha and any hidden colour in transparent pixels.
  for (let i=0,j=0;i<rgba.length;i+=4) {
    const alpha=rgba[i+3]
    for(let c=0;c<3;c++) data[j++]=alpha===255 ? rgba[i+c] : Math.round(255-(255-rgba[i+c])*alpha/255)
  }
  maskRows(boxes,width,height,(a,b)=>data.fill(0,a,b))
  return data
}

// This writer receives pixels only. It cannot copy the source text, forms,
// attachments, history, hidden layers, old metadata or original image streams.
export async function redactionWriter(count,boxes) {
  if (!Number.isInteger(count) || count<1 || !boxes.length) throw failure()
  const byPage=new Map()
  for (const box of boxes) {
    if (!Number.isInteger(box.page) || box.page<1 || box.page>count) throw failure()
    pixels(box,1,1)
    if (!byPage.has(box.page)) byPage.set(box.page,[])
    byPage.get(box.page).push(box)
  }
  const doc=await PDFDocument.create({updateMetadata:false})
  const sizes=[]
  function append({number,rgba,width,height,pageWidth,pageHeight}) {
    if (number!==sizes.length+1 || number>count ||
      ![pageWidth,pageHeight].every(v=>Number.isFinite(v)&&v>0)) throw failure()
    const data=maskedRGB(rgba,width,height,byPage.get(number)||[])
    const ctx=doc.context
    const image=ctx.register(ctx.flateStream(data,{Type:'XObject',Subtype:'Image',
      Width:width,Height:height,ColorSpace:'DeviceRGB',BitsPerComponent:8,Interpolate:false}))
    const page=doc.addPage([pageWidth,pageHeight])
    page.node.set(name('Resources'),ctx.obj({XObject:{PageImage:image}}))
    const commands='q '+pageWidth+' 0 0 '+pageHeight+' 0 0 cm /PageImage Do Q'
    page.node.set(name('Contents'),ctx.register(ctx.flateStream(commands)))
    sizes.push({width,height})
  }
  async function finish(progress=()=>{}) {
    if (sizes.length!==count) throw failure()
    const bytes=await doc.save({updateFieldAppearances:false})
    const saved=await PDFDocument.load(bytes,{updateMetadata:false})
    if (saved.getPageCount()!==count || saved.context.trailerInfo.Info || saved.catalog.has(name('Metadata'))) throw failure()
    for (const [number,areas] of byPage) {
      progress('Verifying redacted pixels on page '+number+'…')
      const {width,height}=sizes[number-1]
      const page=saved.getPage(number-1)
      const stream=page.node.Resources().lookup(name('XObject')).lookup(name('PageImage'))
      if (!(stream instanceof PDFRawStream) || page.node.Annots()) throw failure()
      const pixels=decodePDFRawStream(stream).decode()
      if (pixels.length!==width*height*3) throw failure()
      maskRows(areas,width,height,(a,b)=>{
        for (let i=a;i<b;i++) if (pixels[i]!==0) throw failure()
      })
    }
    return bytes
  }
  return {append,finish}
}
