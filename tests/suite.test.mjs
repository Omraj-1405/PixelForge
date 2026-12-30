import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PDFDocument,PDFName} from 'pdf-lib'
import {strFromU8,unzipSync} from 'fflate'
import jsQR from 'jsqr'
import {matrix,payload} from '../src/suite/qr.js'
import {trimBox,sortLabels} from '../src/suite/labels.js'
import {lookup,find,directory,suggest} from '../src/suite/catalog.js'
import {dimensions,fitBox,repair,grow,bmp,density} from '../src/suite/pixels.js'
import {wordBytes,csvRows,unpack,breakLines} from '../src/suite/documents.js'
import {pageFor} from '../src/site/pages.js'
import {editPDF} from '../src/edit/pdf.js'
import {newLayer,normalise} from '../src/edit/layout.js'
import {writer} from '../src/special/write.js'
import {defaultOptions} from '../src/special/settings.js'
test('Every entry has a unique, reachable route and catalogue search works',()=>{
 assert.equal(new Set(directory.map(x=>x.path)).size,44)
 for(const t of directory)assert.ok(pageFor(t.path))
 assert.equal(find('','Image Tools').length,8)
 assert.equal(suggest('photo 50 KB karni hai')[0],lookup('squeeze'))
 assert.equal(suggest('pdf jodna hai')[0],lookup('merge'))
 assert.equal(suggest('पासपोर्ट')[0],lookup('passport'))
})
test('QR round-trips a UTF-8 message through a separate decoder',()=>{
 const message='हिन्दी & English',rows=matrix(message,'M'),w=(rows.length+8)*6
 const pixels=new Uint8ClampedArray(w*w*4).fill(255)
 for(let y=0;y<w;y++)for(let x=0;x<w;x++){
  if(rows[Math.floor(y/6)-4]?.[Math.floor(x/6)-4])pixels.fill(0,4*(y*w+x),4*(y*w+x)+3)
 }
 assert.equal(jsQR(pixels,w,w).data,message)
 assert.equal(payload('WiFi',{Network:'A;B',Password:'c'}),'WIFI:T:WPA;S:A\\;B;P:c;;')
 assert.throws(()=>payload('Location',{Latitude:200,Longitude:12}))
})
test('Image sizes, crop area, physical density and size padding',()=>{
 assert.deepEqual(dimensions({unit:'in',width:2,height:3,dpi:300}),[600,900])
 assert.deepEqual(fitBox(100,50,1),[.25,0,.5,1])
 const file=density(new Uint8Array(20),'JPEG',300)
 assert.equal(new DataView(file.buffer).getUint16(14),300)
 assert.equal(grow(file,'JPEG',130).length,130*1024)
 assert.throws(()=>grow(file,'PNG',0))
 const b=bmp({width:1,height:1,data:[20,30,40,255]})
 assert.deepEqual([...b.slice(0,2)],[66,77])
})
test('Brush fills the marked area while preserving adjacent pixels',()=>{
 const p=new Uint8ClampedArray(9*4).fill(255);p[16]=0
 const mask=new Uint8Array(9);mask[4]=1
 repair(p,mask,3,3)
 assert.equal(p[16],255);assert.equal(p[12],255)
})
test('CSV quotes, sheet wrapping, Word tables, XML escaping and page breaks',()=>{
 assert.deepEqual(csvRows('a,"one,two"\r\n"three\nfour",5'),[['a','one,two'],['three\nfour','5']])
 assert.throws(()=>csvRows('a,"unfinished'))
 const bytes=wordBytes('Hello & <you>\nPrice\t250\fहिन्दी')
 const files=unzipSync(bytes)
 assert.ok(files['_rels/.rels'])
 const xml=strFromU8(unpack(bytes)['word/document.xml'])
 assert.match(xml,/Hello &amp; &lt;you&gt;/);assert.match(xml,/<w:tbl>/);assert.match(xml,/type="page"/)
 assert.deepEqual(breakLines('abcdefgh',s=>s.length<=4),['abcd','efgh'])
})
test('New shape, link, whiteout, styled text and page changes survive save',async()=>{
 const doc=await PDFDocument.create()
 doc.addPage();doc.addPage()
 const layer=(kind,p={})=>({...newLayer(kind,1,2),...p})
 const layers=['Rectangle','Ellipse','Arrow','Line'].map(shape=>layer('shape',{shape}))
 layers.push(layer('text',{text:'Test',font:'Helvetica-BoldOblique',underline:true}),layer('cover'),layer('link',{url:'https://example.org/a',underline:true}),layer('pageAction',{turn:90}),layer('pageAction',{page:2,turn:0,omit:true}))
 const out=await PDFDocument.load(await editPDF(await doc.save(),layers))
 assert.equal(out.getPageCount(),1)
 const page=out.getPage(0)
 assert.equal(page.getRotation().angle,90)
 const link=page.node.Annots().lookup(0)
 assert.equal(link.lookup(PDFName.of('A')).lookup(PDFName.of('URI')).decodeText(),'https://example.org/a')
 assert.throws(()=>normalise(layer('link',{url:'javascript:void(0)'}),2))
 await assert.rejects(editPDF(await doc.save(),[...layers,layer('pageAction',{omit:true,turn:0})]),/Keep at least/)
})
test('Five labels on two A4 pages and sorting by SKU',async()=>{
 const opts={...defaultOptions('crop'),stock:'a44'}
 const w=await writer('crop',opts,5)
 for(let i=0;i<5;i++)await w.add({width:4,height:4,pageWidth:200,pageHeight:300,rgba:new Uint8ClampedArray(64)},i+1)
 const pdf=await PDFDocument.load((await w.finish()).files[0].bytes)
 assert.equal(pdf.getPageCount(),2);assert.equal(pdf.getPage(0).getWidth(),595.28)
 const src={doc:{getPage:async n=>({getTextContent:async()=>({items:[{str:'SKU: ABC'+(3-n)}]})})}}
 const a=await sortLabels([{number:1,index:0},{number:2,index:0}],[src],'SKU',new AbortController().signal,()=>{})
 assert.equal(a[0].number,2)
 const pix=new Uint8ClampedArray(400).fill(255)
 for(const i of [22,66])pix[4*i]=0
 const box=trimBox({width:10,height:10,rgba:pix})
 assert.ok(box.top<.2&&box.bottom>.6&&box.bottom<.8)
})

test('Style and remove standalone PDF text without changing the source',async()=>{
 const {readDocument,inspect}=await import('../src/edit/pdf.js')
 const {readFile}=await import('node:fs/promises')
 const sample=await readFile('public/sample.pdf')
 const r=inspect(await readDocument(sample),1).runs.find(r=>r.text==='Coastal')
 const edit={kind:'replace',page:1,key:r.key,original:r.text,text:'Blue'}
 for(const style of [{font:'Courier',size:10,align:'Right',color:'#ff3344'},{remove:true}]){
  const bytes=await editPDF(sample,[{...edit,style}])
  const pdf=await PDFDocument.load(bytes)
  assert.equal(pdf.getPageCount(),2)
  assert.ok(!inspect(pdf,1).runs.some(t=>t.text==='Coastal'))
 }
 assert.equal(normalise({...newLayer('stamp',1,3),multi:true,range:'1,3'},3).pages.join(','),'1,3')
})
