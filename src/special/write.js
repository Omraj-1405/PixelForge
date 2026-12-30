import { PDFDocument } from 'pdf-lib'
import { zipSync } from 'fflate'
import { placement, texture } from './settings.js'

const create = () => PDFDocument.create({updateMetadata:false})
const save = doc => doc.save({updateFieldAppearances:false,addDefaultPage:false})

// Lossless image pages keep label bars sharp. No original PDF objects are copied.
function pixels(doc, {width,height,rgba}, grey) {
  if (!(rgba instanceof Uint8ClampedArray) || width*height*4!==rgba.length ||
      ![width,height].every(v=>Number.isInteger(v) && v>0)) throw new Error('Incomplete picture.')
  const data = new Uint8Array(width*height*(grey?1:3))
  for (let i=0,j=0;i<rgba.length;i+=4) {
    data[j++]=rgba[i]
    if (!grey) {data[j++]=rgba[i+1];data[j++]=rgba[i+2]}
  }
  const ctx=doc.context
  return ctx.register(ctx.flateStream(data,{Type:'XObject',Subtype:'Image',Width:width,Height:height,
    ColorSpace:grey?'DeviceGray':'DeviceRGB',BitsPerComponent:8,Interpolate:false}))
}

// Tesseract makes an invisible Unicode PDF layer. Reuse its word positions
// and scale them to our original page in points, independently of render DPI.
async function append(doc, kind, opts, image, ocr, pageNumber,position) {
  const scan = kind==='scan'
  if (scan) texture(image.rgba,opts,pageNumber)
  const tilt = scan ? opts.tilt : 0
  const box = placement(image.pageWidth,image.pageHeight,kind==='crop'?opts.stock:'actual',tilt)
  let page
  if (kind==='ocr' && ocr?.text?.trim()) {
    if (!ocr.pdf?.length) throw new Error('Missing text layer.')
    const layer = await PDFDocument.load(ocr.pdf,{updateMetadata:false})
    if (layer.getPageCount()!==1) throw new Error('Unexpected OCR result.')
    const [copy] = await doc.copyPages(layer,[0])
    page = doc.addPage(copy)
    const {width,height}=page.getSize()
    page.scaleContent(box.w/width,box.h/height)
    page.setSize(box.w,box.h)
  } else if (kind==='crop' && ['a42','a44'].includes(opts.stock)) {
    const count=opts.stock==='a42'?2:4,slot=position%count
    page=slot?doc.getPages().at(-1):doc.addPage([595.28,841.89])
    box.x+=12+(count===4?slot%2*297.64:0)
    box.y+=12+(slot<count/2?420.945:0)
  } else page=doc.addPage([box.w,box.h])

  const imageRef = pixels(doc,image,scan && opts.grey)
  // PDF.js and pdf-lib both understand this standard image drawing operator.
  const name = page.node.newXObject('Page',imageRef)
  const a=tilt*Math.PI/180
  const matrix=[box.width*Math.cos(a),box.width*Math.sin(a),-box.height*Math.sin(a),
    box.height*Math.cos(a),box.x,box.y].map(n=>n.toFixed(7)).join(' ')
  const stream=doc.context.flateStream('q '+matrix+' cm '+name.toString()+' Do Q')
  page.node.addContentStream(doc.context.register(stream))
}

export async function writer(kind, opts, total) {
  if (!Number.isInteger(total) || total<1) throw new Error('No pages to export.')
  const separate = kind==='crop' && opts.bundle==='zip'
  let doc = await create()
  const files=[], readings=[]
  let next=0

  async function add(image,number,ocr) {
    if (next>=total) throw new Error('Too many pages.')
    if (kind==='ocr') {
      if (typeof ocr?.text!=='string') throw new Error('Missing recognition result.')
      readings.push({number,text:ocr.text.trim(),confidence:ocr.confidence})
    }
    await append(doc,kind,opts,image,ocr,number,next)
    next++
    if (separate) {
      const fileName = 'label-'+String(next).padStart(Math.max(3,String(total).length),'0')+'.pdf'
      files.push({name:fileName,bytes:await save(doc)})
      doc = await create()
    }
  }

  async function finish() {
    if (next!==total) throw new Error('Missing pages.')
    if (kind==='ocr' && !readings.some(p=>p.text)) return {empty:true}
    if (separate) {
      const zip=zipSync(Object.fromEntries(files.map(f=>[f.name,f.bytes])),{level:0})
      return {files,zip}
    }
    return {files:[{bytes:await save(doc)}],readings}
  }
  return {add,finish}
}
