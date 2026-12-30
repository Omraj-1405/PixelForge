import {
  PDFDocument, PDFString, degrees, PDFArray, PDFDict, PDFName, PDFHexString, PDFOperator,
  pushGraphicsState, popGraphicsState, concatTransformationMatrix,
  translate, rotateDegrees, rgb, BlendMode, LineCapStyle, PDFBool
} from 'pdf-lib'
import { normalise, boxes, inPDF, pageFrame, pathData } from './layout.js'
import { inspectText, replaceText } from './replace.js'
import { fieldsOf, applyForms } from './forms.js'

const name = PDFName.of
function ink(hex) {
  if (!/^#[a-f\d]{6}$/i.test(hex)) throw new Error('Choose a valid colour.')
  return rgb(...[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255))
}

export async function readDocument(data) {
  const doc = await PDFDocument.load(data,{ updateMetadata:false, throwOnInvalidObject:true })
  const form = doc.catalog.lookupMaybe(name('AcroForm'),PDFDict)
  if (form?.has(name('XFA'))) throw new Error('This PDF uses XFA forms. Save a standard PDF copy first to avoid losing form data.')
  return doc
}

export function inspect(doc, page) {
  return { fields: fieldsOf(doc), runs: inspectText(doc.getPage(page-1)) }
}

// A real Text annotation keeps the note readable in a PDF comment panel.
// A small appearance stream makes the marker portable between PDF readers.
function addNote(page, b, view) {
  const ctx = page.doc.context
  const [x1,y1] = inPDF(view, b.cx-b.w/2, b.cy-b.h/2)
  const [x2,y2] = inPDF(view, b.cx+b.w/2, b.cy+b.h/2)
  const color = ink(b.color)
  const fill = [color.red,color.green,color.blue]
  const body = 'q ' + fill.join(' ') + ' rg 0 0 20 20 re f 0.16 0.16 0.14 RG 1 w 4 14 m 16 14 l 4 10 m 16 10 l 4 6 m 11 6 l S Q'
  const ap = ctx.register(ctx.flateStream(body,{ Type:'XObject', Subtype:'Form', BBox:[0,0,20,20], Resources:{} }))
  const annotation = ctx.obj({
    Type:'Annot', Subtype:'Text', Name:'Comment', P:page.ref, Open:false, F:4, C:fill,
    Rect:[Math.min(x1,x2),Math.min(y1,y2),Math.max(x1,x2),Math.max(y1,y2)],
    Contents:PDFHexString.fromText(b.text), AP:{ N:ap }
  })
  page.node.addAnnot(ctx.register(annotation))
}

async function paint(doc,page,b,view,cache) {
  if (b.kind === 'note') { addNote(page,b,view); return }
  if(b.kind==='link'){
    const [left,bottom]=inPDF(view,b.cx-b.w/2,b.cy+b.h/2)
    const [right,top]=inPDF(view,b.cx+b.w/2,b.cy-b.h/2)
    const node=doc.context.obj({Type:'Annot',Subtype:'Link',P:page.ref,Border:[0,0,0],
      Rect:[Math.min(left,right),Math.min(bottom,top),Math.max(left,right),Math.max(bottom,top)],
      A:{S:'URI',URI:PDFString.of(b.url.replaceAll('(','%28').replaceAll(')','%29'))}})
    page.node.addAnnot(doc.context.register(node))
    if(!b.underline)return
  }
  const opacity = b.opacity/100, color = ink(b.color)
  // Give every watermark its own tagged stream. Other page content is untouched.
  const stream = page.getContentStream(false)
  if (b.kind === 'water') {
    stream.dict.set(name('PFWatermark'),PDFBool.True)
    stream.push(PDFOperator.of('BDC',[name('Artifact'),doc.context.obj({ Type:'Pagination', Subtype:'Watermark' })]))
  }
  page.pushOperators(pushGraphicsState(),concatTransformationMatrix(...view.matrix),
    translate(b.cx,view.h-b.cy),rotateDegrees(-b.angle))
  if (b.lines) {
    if (!cache.fonts.has(b.font)) cache.fonts.set(b.font,await doc.embedFont(b.font))
    const font = cache.fonts.get(b.font)
    for (const line of b.lines) if (line.str) {
      page.drawText(line.str,{ font, size:b.size, x:line.x, y:-line.y, color, opacity })
      if(b.underline)page.drawLine({start:{x:line.x,y:-line.y-b.size*.1},end:{x:line.x+line.width,y:-line.y-b.size*.1},color,opacity,thickness:b.size*.065})
    }
    if (b.kind === 'stamp') page.drawRectangle({ x:-b.w/2,y:-b.h/2,width:b.w,height:b.h,
      borderWidth:b.size*.075,borderColor:color,borderOpacity:opacity })
  } else if (b.kind==='cover') {
    page.drawRectangle({x:-b.w/2,y:-b.h/2,width:b.w,height:b.h,color,opacity})
  } else if (b.kind==='shape'||b.kind==='link') {
    const x=b.w/2,y=b.h/2,thickness=(b.thickness||2)*b.scale
    const edge={borderColor:color,borderOpacity:opacity,borderWidth:thickness,...b.filled?{color,opacity}:{}}
    if(b.kind==='link')page.drawLine({start:{x:-x,y:-y},end:{x,y:-y},color,opacity,thickness})
    else if(b.shape==='Ellipse')page.drawEllipse({x:0,y:0,xScale:x,yScale:y,...edge})
    else if(b.shape==='Rectangle')page.drawRectangle({x:-x,y:-y,width:b.w,height:b.h,...edge})
    else {
      const line=(x1,y1,x2,y2)=>page.drawLine({start:{x:x1,y:y1},end:{x:x2,y:y2},color,opacity,thickness})
      line(-x,0,x,0)
      if(b.shape==='Arrow'){const a=Math.min(x,y,16);line(x-a,a,x,0);line(x-a,-a,x,0)}
    }
  } else if (b.kind === 'highlight') {
    page.drawRectangle({ x:-b.w/2,y:-b.h/2,width:b.w,height:b.h,color,opacity, blendMode:BlendMode.Multiply })
  } else if (b.kind === 'pen') {
    page.drawSvgPath(pathData(b.points),{ x:0,y:0,scale:b.scale,borderWidth:b.size/b.scale,
      borderColor:color,borderOpacity:opacity,borderLineCap:LineCapStyle.Round })
  } else if (b.asset) {
    if (!cache.images.has(b.asset.file)) {
      const bytes = await b.asset.file.arrayBuffer()
      const image = b.asset.kind === 'jpeg' ? await doc.embedJpg(bytes) : await doc.embedPng(bytes)
      cache.images.set(b.asset.file,image)
    }
    page.drawImage(cache.images.get(b.asset.file),{ x:-b.w/2,y:-b.h/2,width:b.w,height:b.h,opacity })
  } else throw new Error('An edit could not be drawn.')
  page.pushOperators(popGraphicsState())
  if (b.kind === 'water') stream.push(PDFOperator.of('EMC'))
}

export async function editPDF(bytes, layers, report = () => {}) {
  if (!layers.length) throw new Error('Add at least one change before previewing.')
  const doc = await readDocument(bytes)
  const count = doc.getPageCount()
  const cache = { fonts:new Map(), images:new Map() }
  const edits = layers.map(item => normalise(item,count))
  const byPage = new Map()
  for (const edit of edits) {
    if (edit.kind === 'form') continue
    for (const page of edit.pages || [edit.page]) {
      if (!byPage.has(page)) byPage.set(page,[])
      byPage.get(page).push(edit)
    }
  }
  for (const [number,items] of byPage) {
    report('Editing page ' + number + ' of ' + count + '…')
    const page = doc.getPage(number-1), view = pageFrame(page)
    const changes = items.filter(item=>item.kind === 'replace')
    if (changes.length) await replaceText(page,changes)
    // Protect a different page that shares this page's Contents or Annots array.
    for (const key of ['Contents','Annots']) {
      const array = page.node.lookup(name(key))
      if (array instanceof PDFArray) page.node.set(name(key),array.clone(doc.context))
    }
    for (const item of items) {
      for (const box of boxes(item,view,number)) await paint(doc,page,box,view,cache)
    }
  }
  applyForms(doc,edits.filter(item=>item.kind === 'form'))
  // Apply page changes last so marks and form fields keep their original coordinates.
  const changes=edits.filter(l=>l.kind==='pageAction')
  const removed=[...new Set(changes.filter(l=>l.omit).map(l=>l.page-1))]
  if(removed.length>=count)throw Error('Keep at least one page.')
  for(const item of changes){
    const p=doc.getPage(item.page-1)
    if(item.turn)p.setRotation(degrees((p.getRotation().angle+item.turn)%360))
  }
  for(const i of removed.sort((a,b)=>b-a))doc.removePage(i)
  report('Writing your PDF…')
  return doc.save({ updateFieldAppearances:false, useObjectStreams:true })
}

// A local practice document with real form widgets and editable sample text.
export async function sampleForm() {
  const doc = await PDFDocument.create({ updateMetadata:false })
  const page = doc.addPage([540,660])
  const form = doc.getForm()
  const regular = await doc.embedFont('Helvetica')
  const bold = await doc.embedFont('Helvetica-Bold')
  const navy = ink('#192746'), teal = ink('#087568')
  const field = { backgroundColor:ink('#f4f8fb'),borderColor:ink('#94a8ba'),borderWidth:1,textColor:navy }
  const label = (str,x,y,size=13,font=regular,color=navy) => page.drawText(str,{x,y,font,size,color})
  page.drawRectangle({x:0,y:514,width:540,height:146,color:ink('#e1f5ed')})
  label('FIELD SCHOOL     /     REGISTRATION',38,610,12,bold,teal)
  label('Coastal workshop',38,562,36,bold)
  label('Fill in your details and choose a session.',38,534)
  label('Full name',38,471,14,bold)
  const name = form.createTextField('Full name')
  name.addToPage(page,{ ...field,x:38,y:420,width:464,height:36 })
  name.setFontSize(15)
  label('Workshop',38,383,14,bold)
  const choice = form.createDropdown('Workshop')
  choice.setOptions(['Photography','Ecology','Illustration'])
  choice.select('Ecology')
  choice.addToPage(page,{ ...field,x:38,y:332,width:464,height:36 })
  label('Session',38,294,14,bold)
  const group = form.createRadioGroup('Session')
  for(const [x,option] of [[38,'Morning'],[212,'Afternoon']]) {
    group.addOptionToPage(option,page,{...field,x,y:255,width:18,height:18})
    label(option,x+28,259)
  }
  form.createCheckBox('Confirmed').addToPage(page,{...field,x:38,y:196,width:18,height:18})
  label('I confirm my attendance.',66,200)
  label('Signature',38,150,14,bold)
  page.drawRectangle({ x:38,y:57,width:464,height:78,borderColor:field.borderColor,borderWidth:1 })
  form.updateFieldAppearances(regular)
  return doc.save()
}
