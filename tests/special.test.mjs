import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { readFile, stat } from 'node:fs/promises'
import { createWorker } from 'tesseract.js'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import { PDFDocument } from 'pdf-lib'
import { unzipSync } from 'fflate'
import { toolPath, tools } from '../src/data/tools.js'
import { defaultOptions, plan, whole, selection, regions, placement, texture } from '../src/special/settings.js'
import { writer } from '../src/special/write.js'
import { sampleLabels } from '../src/special/samples.js'
import { recognitionOptions } from '../src/special/ocr.js'
import { ocrFiles } from '../scripts/ocr-assets.mjs'

const opts=defaultOptions('crop')
const inputs=[{count:2,name:'A.pdf'},{count:3,name:'B.pdf'}]
const bitmap = () => ({width:2,height:1,pageWidth:100,pageHeight:50,
  rgba:new Uint8ClampedArray([255,0,0,255,0,200,0,255])})
async function inspect(bytes,run) {
  const task=pdfjs.getDocument({data:new Uint8Array(bytes),useSystemFonts:true,isEvalSupported:false})
  try {return await run(await task.promise)} finally {await task.destroy()}
}
async function render(doc,n=1,scale=1) {
  const page=await doc.getPage(n)
  const viewport=page.getViewport({scale})
  const {canvas}=doc.canvasFactory.create(Math.ceil(viewport.width),Math.ceil(viewport.height))
  await page.render({canvas,viewport,background:'white'}).promise
  return canvas
}
test('The three new tools are independently addressable',()=>{
  assert.deepEqual(tools.filter(t=>t.phase===6).map(toolPath),['/special/crop','/special/ocr','/special/scan'])
})
test('Batch labels keep file order, then selected page order, then row order',()=>{
  const pages=plan('crop',inputs,{...opts,range:'2,1',area:whole,grid:'2x2'})
  assert.equal(pages.length,16)
  assert.deepEqual(pages[2],{index:0,number:2,region:{left:0,right:.5,top:.5,bottom:1},cut:2})
  assert.equal(pages[8].index,1)
  assert.equal(pages[8].number,2)
  assert.equal(pages[12].number,1)
  assert.equal(plan('crop',inputs,opts).length,5)
})
test('Ranges are checked against every file and invalid settings are refused',()=>{
  assert.throws(()=>plan('crop',inputs,{...opts,range:'1-3'}),/A.pdf/)
  assert.throws(()=>plan('crop',inputs,{...opts,range:'1,1'}),/twice/)
  assert.throws(()=>plan('scan',inputs.slice(0,1),{...opts,dpi:144,grain:80}),/grain/)
  assert.throws(()=>plan('ocr',inputs.slice(0,1),{...opts,dpi:216,language:'outside'}),/language/)
  assert.throws(()=>plan('crop',inputs,{...opts,dpi:0}),/resolution/)
  assert.throws(()=>regions({...opts,area:{...whole,bottom:0}}),/rectangle/)
})
test('Reverse drags clip to the visible page and uneven grids meet at their edges',()=>{
  const area=selection({x:1.4,y:.9},{x:.2,y:-.1})
  assert.deepEqual(area,{left:.2,top:0,right:1,bottom:.9})
  const tiles=regions({...opts,area,grid:'2x3'})
  assert.equal(tiles[0].bottom,tiles[2].top)
  assert.equal(tiles[5].bottom,.9)
})
test('4 × 6 and A6 keep proportions, and tilt keeps all four corners inside the sheet',()=>{
  const label=placement(200,400,'4x6')
  assert.deepEqual([label.w,label.h,label.width,label.height],[288,432,216,432])
  assert.equal(placement(50,40,'a6').w,105*72/25.4)
  for (const angle of [-5,.5,4]) {
    const b=placement(330,450,'actual',angle)
    const c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180)
    for(const u of [0,b.width]) for(const v of [0,b.height]){
      const x=b.x+u*c-v*s,y=b.y+u*s+v*c
      assert.ok(x>=-1e-6 && x<=b.w+1e-6 && y>=-1e-6 && y<=b.h+1e-6)
    }
  }
})
test('Grain is reproducible, greyscale removes colour and zero strength keeps colour',()=>{
  const cfg={grey:true,grain:30}
  const a=texture(bitmap().rgba,cfg,2)
  assert.equal(a[0],a[2])
  assert.deepEqual(a,texture(bitmap().rgba,cfg,2))
  assert.notDeepEqual(a,texture(bitmap().rgba,cfg,3))
  assert.deepEqual(bitmap().rgba,texture(bitmap().rgba,{grain:0,grey:false},1))
})
test('Practice batch contains two separate PDFs with distinct labels',async()=>{
  const docs=await sampleLabels()
  assert.equal(docs.length,2)
  for (const [i,f] of docs.entries()) await inspect(f.bytes,async doc=>{
    const content=await (await doc.getPage(1)).getTextContent()
    const text=content.items.map(t=>t.str).join(' ')
    assert.match(text,i===0?/Cedar Studio/:/Iris Press/)
    assert.match(text,i===0?/Rose Books/:/Pine Workshop/)
  })
})
test('Combined labels reopen with the requested count, stock and no old text',async()=>{
  const output=await writer('crop',{...opts,stock:'6x4'},2)
  await output.add(bitmap(),1)
  await assert.rejects(output.finish(),/Missing/)
  await output.add(bitmap(),2)
  const {files}=await output.finish()
  await inspect(files[0].bytes,async doc=>{
    assert.equal(doc.numPages,2)
    const p=await doc.getPage(2)
    assert.deepEqual(p.view,[0,0,432,288])
    assert.equal((await p.getTextContent()).items.length,0)
    const canvas=await render(doc)
    assert.equal(canvas.getContext('2d').getImageData(24,120,1,1).data[0],255)
    assert.equal(canvas.getContext('2d').getImageData(24,120,1,1).data[1],0)
  })
})
test('Label ZIP entries match the separate PDF previews exactly',async()=>{
  const output=await writer('crop',{...opts,bundle:'zip'},2)
  await output.add(bitmap(),1)
  await output.add(bitmap(),2)
  const {files,zip}=await output.finish()
  const contents=unzipSync(zip)
  assert.deepEqual(Object.keys(contents),['label-001.pdf','label-002.pdf'])
  for (const file of files) {
    assert.deepEqual(contents[file.name],file.bytes)
    assert.equal((await PDFDocument.load(file.bytes)).getPageCount(),1)
  }
})
test('Empty OCR returns a clear no-text result and incomplete bitmaps fail',async()=>{
  const output=await writer('ocr',defaultOptions('ocr'),1)
  await output.add(bitmap(),1,{text:'  '})
  assert.equal((await output.finish()).empty,true)
  const bad=await writer('scan',defaultOptions('scan'),1)
  await assert.rejects(bad.add({...bitmap(),width:99},1),/picture/)
})
test('All three OCR cores and both local language resources are present',async()=>{
  assert.equal(Object.keys(ocrFiles).length,6)
  for (const source of Object.values(ocrFiles)) assert.ok((await stat('node_modules/'+source)).size>100000)
})
test('Real scan to OCR round trip adds searchable words without changing visible pixels',async()=>{
  const original=await readFile('public/sample.pdf')
  const src=await inspect(original,doc=>render(doc,1,2))
  const {width,height}=src
  const image=canvas=>({width,height,pageWidth:width/2,pageHeight:height/2,
    rgba:new Uint8ClampedArray(canvas.getContext('2d').getImageData(0,0,width,height).data)})
  const scanner=await writer('scan',{...defaultOptions('scan'),tilt:0},1)
  await scanner.add(image(src),1)
  const scan=(await scanner.finish()).files[0].bytes
  const canvas=await inspect(scan,async doc=>{
    assert.equal((await (await doc.getPage(1)).getTextContent()).items.length,0)
    return render(doc,1,2)
  })
  const o={...defaultOptions('ocr'),dpi:144,layout:'11'}
  const worker=await createWorker('eng',1,{langPath:resolve('node_modules/@tesseract.js-data/eng/4.0.0_best_int'),cacheMethod:'none'})
  try {
    const {data}=await worker.recognize(canvas.toBuffer('image/png'),recognitionOptions(o),{pdf:true,text:true})
    assert.match(data.text,/Coastal/i)
    const output=await writer('ocr',o,2)
    await output.add(image(canvas),1,data)
    await output.add(bitmap(),2,{text:'',confidence:0})
    const {files,readings}=await output.finish()
    assert.equal(readings[1].text,'')
    await inspect(files[0].bytes,async doc=>{
      assert.equal(doc.numPages,2)
      const p=await doc.getPage(1)
      const text=await p.getTextContent()
      assert.match(text.items.map(t=>t.str).join(' '),/Coastal/i)
      assert.equal(p.view[2],width/2)
      const result=await render(doc,1,2)
      assert.ok(Buffer.from(image(canvas).rgba).equals(Buffer.from(image(result).rgba)))
    })
  } finally {await worker.terminate()}
})

test('The shared renderer crops the rotated visible page and preserves normal full-page rendering',async()=>{
  const { readPixels }=await import('../src/lib/readPixels.js')
  const { rgb, degrees }=await import('pdf-lib')
  const source=await PDFDocument.create()
  const sheet=source.addPage([220,120])
  sheet.setCropBox(10,10,200,100)
  sheet.drawRectangle({x:10,y:10,width:100,height:100,color:rgb(1,0,0)})
  sheet.drawRectangle({x:110,y:10,width:100,height:100,color:rgb(0,0,1)})
  sheet.setRotation(degrees(90))
  const signal=new AbortController().signal
  await inspect(await source.save(),async doc=>{
    const create=()=>doc.canvasFactory.create(1,1).canvas
    const read=region=>readPixels(doc,1,72,signal,region,create)
    const full=await read()
    assert.deepEqual([full.width,full.height],[100,200])
    const top=await read({...whole,bottom:.5})
    const bottom=await read({...whole,top:.5})
    assert.deepEqual([top.pageWidth,top.pageHeight],[100,100])
    assert.deepEqual([...top.rgba.slice(0,4)],[255,0,0,255])
    assert.deepEqual([...bottom.rgba.slice(0,4)],[0,0,255,255])
    assert.ok(Buffer.from(full.rgba).equals(Buffer.concat([Buffer.from(top.rgba),Buffer.from(bottom.rgba)])))
  })
})
