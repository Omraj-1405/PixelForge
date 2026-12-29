import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PDFDocument, PDFName, PDFBool, degrees, decodePDFRawStream } from 'pdf-lib'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import { tools, toolPath } from '../src/data/tools.js'
import { boxes, newLayer, history, emptyHistory, modes, inPDF, normalise, stroke, frame } from '../src/edit/layout.js'
import { readDocument, editPDF, inspect, sampleForm } from '../src/edit/pdf.js'

const sample = new Uint8Array(await readFile(new URL('../public/sample.pdf', import.meta.url)))
const tiny = new File([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')], 'dot.png')
const mark = (kind, props={}) => ({...newLayer(kind,1,2), ...props})
const asset = {file:tiny,kind:'png',aspect:1}
const view = frame([0,0,500,720])
const workshop = await sampleForm()

async function checkPDF(bytes,check) {
  const task = pdfjs.getDocument({data:bytes.slice(),isEvalSupported:false,useSystemFonts:true})
  try { await check(await task.promise) }
  finally { await task.destroy() }
}
async function lines(page) { return (await page.getTextContent()).items.map(i=>i.str).filter(Boolean) }

test('Each edit card leads to a real editing mode',()=>{
  const edit = tools.filter(t=>t.phase===4)
  assert.equal(edit.length,6)
  for (const item of edit) {
    assert.equal(toolPath(item),'/edit/'+item.icon)
    assert.ok(modes[item.icon])
  }
})

test('Edits, moves, deletion, undo, redo and branching have independent snapshots',()=>{
  const item = mark('text',{id:'a',text:'One'})
  const a = history(emptyHistory,{type:'put',layer:item})
  const b = history(a,{type:'put',layer:{...item,x:.7}})
  const deleted = history(b,{type:'delete',id:'a'})
  const back = history(deleted,{type:'undo'})
  assert.equal(back.layers.length,1)
  assert.equal(back.layers[0].x,.7)
  assert.equal(history(back,{type:'undo'}).layers[0].x,.5)
  assert.deepEqual(history(back,{type:'redo'}).layers,[])
  assert.equal(history(back,{type:'put',layer:mark('note',{id:'b'})}).future.length,0)
  assert.equal(emptyHistory.layers.length,0)
})

test('Bad ranges, invalid content and unavailable glyphs give actionable errors',()=>{
  assert.throws(()=>normalise(mark('water',{range:'1,1'}),2),/twice/)
  assert.throws(()=>normalise(mark('margin',{header:'Test',range:'3'}),2),/between/)
  assert.throws(()=>normalise(mark('text',{text:'हिन्दी'}),2),/cannot print/)
  assert.throws(()=>normalise(mark('numbers',{start:-3}),2),/start number/)
  assert.throws(()=>normalise(mark('sign'),2),/signature/)
  assert.throws(()=>normalise(mark('note'),2),/Enter/)
  assert.throws(()=>normalise(mark('pen'),2),/Draw/)
})

test('Selected pages are ordered and numbered consecutively from the requested start',()=>{
  const item = normalise(mark('numbers',{range:'4,2-3',start:9}),4)
  assert.deepEqual(item.pages,[2,3,4])
  assert.deepEqual(boxes(item,view,1),[])
  assert.equal(boxes(item,view,3)[0].lines[0].str,'Page 10 of 11')
})

test('Large rotated marks and tall photos stay inside the visible page',()=>{
  for (const item of [mark('water',{text:'Example '.repeat(90),angle:75,position:'Bottom right'}),
    mark('image',{asset:{...asset,aspect:.025},angle:48,x:.01,y:.99})]) {
    const [box] = boxes(normalise(item,2),view,1)
    const t = box.angle * Math.PI / 180
    const dx = (box.w*Math.abs(Math.cos(t))+box.h*Math.abs(Math.sin(t)))/2
    const dy = (box.h*Math.abs(Math.cos(t))+box.w*Math.abs(Math.sin(t)))/2
    assert.ok(box.cx>=dx-.001 && box.cy>=dy-.001 && box.cx+dx<=500.001 && box.cy+dy<=720.001)
  }
})

test('Crop and rotation agree with the independent PDF.js viewport in all four orientations',async()=>{
  const doc = await PDFDocument.create()
  const angles=[0,90,180,270]
  for (const angle of angles) {
    const p=doc.addPage([550,770])
    p.setCropBox(20,40,430,680)
    p.setRotation(degrees(angle))
  }
  const output=await editPDF(await doc.save(),angles.map((_,i)=>mark('text',{page:i+1,text:'Anchor',x:.3,y:.45})))
  await checkPDF(output,async pdf=>{
    for (const [i,angle] of angles.entries()) {
      const p=await pdf.getPage(i+1), vp=p.getViewport({scale:1}), g=frame(p.view,angle)
      const near=(a,b)=>assert.ok(Math.abs(a-b)<.01,a+' vs '+b)
      const [x,y]=vp.convertToViewportPoint(...inPDF(g,59,130))
      near(x,59); near(y,130)
      const [item]=(await p.getTextContent()).items
      const [left,baseline]=vp.convertToViewportPoint(...item.transform.slice(4))
      const [box]=boxes(normalise(mark('text',{text:'Anchor',x:.3,y:.45}),2),g,1)
      near(left,box.cx+box.lines[0].x)
      near(baseline,box.cy+box.lines[0].y)
    }
  })
})

test('A supported original line really changes in extracted text',async()=>{
  const run=inspect(await readDocument(sample),1).runs.find(r=>r.text==='Coastal')
  assert.ok(run)
  const out=await editPDF(sample,[mark('replace',{key:run.key,original:run.text,text:'Bay'}),mark('text',{text:'New line'})])
  await checkPDF(out,async pdf=>{
    const text=await lines(await pdf.getPage(1))
    assert.ok(text.includes('Bay') && text.includes('New line'))
    assert.equal(text.includes('Coastal'),false)
  })
})

test('An oversized, stale or unknown replacement cannot be written',async()=>{
  const run=inspect(await readDocument(sample),1).runs[0]
  const change=mark('replace',{key:run.key,original:run.text,text:'W'.repeat(200)})
  await assert.rejects(editPDF(sample,[change]),/shorter/)
  await assert.rejects(editPDF(sample,[{...change,text:'a',original:'Old'}]),/has changed/)
  await assert.rejects(editPDF(sample,[{...change,key:'unrelated'}]),/safely/)
})

test('Unsupported streams and scans do not offer text replacement',async()=>{
  const doc=await PDFDocument.create()
  const page=doc.addPage()
  page.drawImage(await doc.embedPng(await tiny.arrayBuffer()),{x:0,y:0,width:20,height:20})
  const second=doc.addPage()
  second.drawText('Line one\nLine two')
  const reopened=await readDocument(await doc.save())
  for (const n of [1,2]) assert.equal(inspect(reopened,n).runs.length,0)
})

test('Text, choice, radio and check fields remain fillable after download',async()=>{
  const items=inspect(await readDocument(workshop),1).fields
  const values=['Alex Rivera','Photography','Morning',true]
  assert.deepEqual(items.map(f=>f.type),['text','choice','radio','check'])
  const result=await editPDF(workshop,items.map((f,i)=>({...f,kind:'form',value:values[i]})))
  assert.deepEqual(inspect(await readDocument(result),1).fields.map(f=>f.value),values)
  await checkPDF(result,async pdf=>{
    const widgets=await (await pdf.getPage(1)).getAnnotations()
    assert.equal(widgets.find(w=>w.fieldName==='Full name').fieldValue,values[0])
    assert.ok(widgets.every(w=>w.subtype==='Widget' && !w.readOnly))
  })
})

test('Unsupported fields stay out of the options, invalid choices are rejected',async()=>{
  const doc=await readDocument(workshop)
  doc.getForm().getTextField('Full name').enableReadOnly()
  assert.equal(inspect(doc,1).fields.length,3)
  await assert.rejects(editPDF(workshop,[mark('form',{name:'Session',value:'Midnight'})]),/available option/)
  const acro=doc.catalog.lookup(PDFName.of('AcroForm'))
  acro.set(PDFName.of('XFA'),doc.context.obj([]))
  await assert.rejects(readDocument(await doc.save({updateFieldAppearances:false})),/XFA/)
})

test('Numbering, header and footer, stamp and watermarks land on the intended pages only',async()=>{
  const doc=await PDFDocument.create()
  doc.addPage();doc.addPage()
  const raw=await doc.save()
  const result=await editPDF(raw,[
    mark('numbers'),mark('margin',{header:'Chapter',footer:'Notes',align:'Left'}),
    mark('stamp',{text:'PAID'}),mark('water',{text:'COPY',range:'2',angle:-38,opacity:18}),
    mark('water',{medium:'Image',asset,range:'2',position:'Top right'})
  ])
  await checkPDF(result,async pdf=>{
    const one=await lines(await pdf.getPage(1)), two=await lines(await pdf.getPage(2))
    for (const text of ['Chapter','Notes']) assert.ok(one.includes(text)&&two.includes(text))
    assert.ok(one.includes('Page 1 of 2') && two.includes('Page 2 of 2'))
    assert.ok(one.includes('PAID') && !two.includes('PAID'))
    assert.ok(!one.includes('COPY') && two.includes('COPY'))
  })
  const saved=await readDocument(result)
  const flagged=page=>page.node.Contents().asArray().map(ref=>saved.context.lookup(ref))
    .filter(s=>s.dict.get(PDFName.of('PFWatermark'))===PDFBool.True)
  assert.equal(flagged(saved.getPage(0)).length,0)
  assert.equal(flagged(saved.getPage(1)).length,2)
  for(const s of flagged(saved.getPage(1))) assert.match(new TextDecoder().decode(decodePDFRawStream(s).decode()),/Watermark[\s\S]+BDC[\s\S]+EMC/)
})

test('A sticky note is a real comment that supports Unicode',async()=>{
  const out=await editPDF(sample,[mark('note',{text:'Review · जाँच'})])
  await checkPDF(out,async pdf=>{
    const notes=await (await pdf.getPage(1)).getAnnotations()
    assert.equal(notes.find(a=>a.subtype==='Text').contentsObj.str,'Review · जाँच')
  })
})

test('Images, signatures, highlights and pen strokes survive the PDF writer',async()=>{
  const doc=await PDFDocument.create()
  doc.addPage([500,720])
  const pen=stroke([[40,80],[45,96],[80,90]],mark('pen'),view)
  const result=await editPDF(await doc.save(),[pen,mark('image',{asset}),mark('sign',{asset}),mark('highlight')])
  await checkPDF(result,async pdf=>{
    const ops=await (await pdf.getPage(1)).getOperatorList()
    assert.equal(ops.fnArray.filter(op=>op===pdfjs.OPS.paintImageXObject || op===pdfjs.OPS.paintInlineImageXObject).length,2)
    assert.ok(ops.fnArray.includes(pdfjs.OPS.constructPath))
  })
})

test('An empty edit list and a broken input do not produce downloads',async()=>{
  await assert.rejects(editPDF(sample,[]),/at least one/)
  await assert.rejects(editPDF(new Uint8Array([1,2]),[mark('stamp')]))
})
