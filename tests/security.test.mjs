import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PDFName, PDFHexString, decodePDFRawStream, degrees } from 'pdf-lib'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import { tools, toolPath } from '../src/data/tools.js'
import { newLayer } from '../src/edit/layout.js'
import { readDocument, editPDF, sampleForm } from '../src/edit/pdf.js'
import { passwordProblem, rectangle, securityInfo } from '../src/security/settings.js'
import { checkLocked, protect, unlock } from '../src/security/password.js'
import { revise, propertiesOf, marksOf, sampleMarks } from '../src/security/document.js'
import { maskedRGB, redactionWriter, pixels } from '../src/security/redaction.js'

const sample=new Uint8Array(await readFile(new URL('../public/sample.pdf',import.meta.url)))
const name=PDFName.of
const pass='Practice test - 75%'
const locked=await protect(sample,pass,pass)
const marked=await sampleMarks(sample)
const marks=marksOf(await readDocument(marked))
const plain=async bytes=>readDocument(bytes)
const view=async(bytes,password,check)=>{
  const task=pdfjs.getDocument({data:bytes.slice(),password,isEvalSupported:false,useSystemFonts:true})
  try { return await check(await task.promise) }
  finally { await task.destroy() }
}
const words=(bytes,password)=>view(bytes,password,async doc=>{
  const pages=[]
  for(let i=1;i<=doc.numPages;i++) {
    const page=await doc.getPage(i)
    pages.push((await page.getTextContent()).items.map(t=>t.str).join(' '))
  }
  return pages
})

test('All five security cards are reachable, with no extra enabled phases',()=>{
  const ids=tools.filter(t=>t.phase===5).map(t=>t.icon)
  assert.deepEqual(ids.sort(),Object.keys(securityInfo).sort())
  for (const id of ids) assert.equal(toolPath({icon:id,phase:5}),'/security/'+id)
})

test('Reject missing, different, truncated and unsafe password input',async()=>{
  assert.match(passwordProblem('',''),/Enter/)
  assert.match(passwordProblem('x','y'),/match/)
  assert.match(passwordProblem('a\0b'),/control/)
  assert.match(passwordProblem('é'.repeat(64)),/127/)
  assert.equal(passwordProblem(' test ',' test '),'')
  await assert.rejects(protect(sample,'a','b'),/match/)
  await assert.rejects(unlock(locked,''),/Enter/)
})

test('Protected file needs a password in independent PDF.js and reopens with the supplied one',async()=>{
  await checkLocked(locked)
  await assert.rejects(words(locked),{name:'PasswordException'})
  await assert.rejects(words(locked,'test-wrong'),{name:'PasswordException'})
  assert.deepEqual(await words(locked,pass),await words(sample))
  assert.ok(new TextDecoder('latin1').decode(locked).includes('/AESV3'))
})

test('Wrong password yields only a generic error and no unlocked output',async()=>{
  const wrong='not-the-demo-value'
  await assert.rejects(unlock(locked,wrong),error=>/Incorrect password/.test(error.message) && !error.message.includes(wrong))
  await assert.rejects(unlock(sample,'anything'),/not encrypted/)
  await assert.rejects(protect(locked,pass,pass),/already protected/)
})

test('Unlock round trip preserves pages and leaves the protected file intact',async()=>{
  const copy=locked.slice()
  const out=await unlock(locked,pass)
  assert.deepEqual(await words(out),await words(sample))
  await assert.rejects(checkLocked(out),/not encrypted/)
  assert.deepEqual(locked,copy)
})

test('Spaces and punctuation remain part of a password',async()=>{
  const phrase=' --test=Coast @ 7 '
  const encrypted=await protect(sample,phrase,phrase)
  await assert.rejects(unlock(encrypted,phrase.trim()),/Incorrect/)
  assert.deepEqual(await words(await unlock(encrypted,phrase)),await words(sample))
})

test('A damaged PDF cannot be protected or mistaken for a locked input',async()=>{
  const bad=new TextEncoder().encode('%PDF-1.7\nstartxref\n0\n%%EOF')
  await assert.rejects(checkLocked(bad))
  await assert.rejects(protect(bad,pass,pass))
})

async function withMetadata() {
  const doc=await plain(sample)
  doc.setTitle('OLD TITLE')
  doc.setAuthor('Old Identity')
  doc.setCreationDate(new Date('2022-02-02T00:00:00Z'))
  doc.context.lookup(doc.context.trailerInfo.Info).set(name('PrivateLabel'),PDFHexString.fromText('Stored elsewhere'))
  const xml=doc.context.stream('<xmp>old-record</xmp>',{Type:'Metadata',Subtype:'XML'})
  doc.catalog.set(name('Metadata'),doc.context.register(xml))
  return doc.save()
}

test('Document property edits preserve Unicode and discard conflicting XMP, dates and custom fields',async()=>{
  const input=await withMetadata()
  const before=propertiesOf(await plain(input))
  assert.ok(before.xmp && before.extra.includes('PrivateLabel'))
  const fields={Title:'समुद्र',Subject:'Review',Creator:'School',Producer:'Studio',Keywords:'a, b',Author:'Zoë'}
  const output=await revise(input,'metadata',{fields})
  assert.deepEqual(propertiesOf(await plain(output)),{fields,extra:[],xmp:false})
  assert.deepEqual(await words(output),await words(sample))
  assert.equal(propertiesOf(await plain(input)).fields.Author,'Old Identity')
})

test('Clear all removes document Info and catalog Metadata without library branding',async()=>{
  const output=await revise(await withMetadata(),'metadata',{fields:{}})
  const doc=await plain(output)
  assert.equal(doc.context.trailerInfo.Info,undefined)
  assert.equal(doc.catalog.has(name('Metadata')),false)
  await view(output,undefined,async pdf=>{
    const {info,metadata}=await pdf.getMetadata()
    assert.equal(metadata,null)
    for(const key of ['Creator','Producer','Title','Author','CreationDate','ModDate']) assert.equal(info[key],undefined)
  })
})

test('Updating properties keeps the four fillable sample fields',async()=>{
  const output=await revise(await sampleForm(),'metadata',{fields:{Title:'Workshop'}})
  assert.equal((await plain(output)).getForm().getFields().length,4)
})

test('Remove only the selected separate Phase 4 watermark and keep original text',async()=>{
  assert.equal(marks.length,2)
  const output=await revise(marked,'erase',{selected:[marks[1].id],owned:true})
  const text=await words(output)
  assert.match(text[0],/SAMPLE/)
  assert.doesNotMatch(text[1],/SAMPLE/)
  assert.match(text[1],/Seabirds/)
  assert.deepEqual(marksOf(await plain(output)).map(m=>m.page),[1])
  assert.equal(marksOf(await plain(marked)).length,2)
})

test('Ordinary text, stamps and mixed tagged streams are never treated as separate watermarks',async()=>{
  const stamped=await editPDF(sample,[newLayer('stamp',1,2)])
  const doc=await plain(stamped)
  const mixed=doc.context.flateStream('/Artifact << /Subtype /Watermark >> BDC q 1 g Q EMC q 0 g Q')
  doc.getPage(0).node.Contents().push(doc.context.register(mixed))
  assert.deepEqual(marksOf(await plain(await doc.save())),[])
  await assert.rejects(revise(marked,'erase',{selected:[marks[0].id],owned:false}),/own document/)
  await assert.rejects(revise(marked,'erase',{selected:['invalid'],owned:true}),/supported/)
})

test('A separate Watermark annotation can be removed without removing a sticky note',async()=>{
  const annotated=await editPDF(sample,[{...newLayer('note',1,2),text:'Review'}])
  const doc=await plain(annotated)
  doc.getPage(0).node.addAnnot(doc.context.register(doc.context.obj({Type:'Annot',Subtype:'Watermark',Rect:[0,0,10,10]})))
  const input=await doc.save()
  const mark=marksOf(await plain(input))[0]
  const output=await revise(input,'erase',{selected:[mark.id],owned:true})
  const saved=await plain(output)
  assert.equal(saved.getPage(0).node.Annots().size(),1)
  assert.equal(marksOf(saved).length,0)
})

test('Image watermarks are separate objects and the removal leaves the underlying page',async()=>{
  const bytes=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')
  const asset={file:new File([bytes],'dot.png'),kind:'png',aspect:1}
  const source=await editPDF(sample,[{...newLayer('water',1,2),medium:'Image',asset,range:'1'}])
  const found=marksOf(await plain(source))
  assert.equal(found.length,1)
  const output=await revise(source,'erase',{selected:[found[0].id],owned:true})
  assert.deepEqual(await words(output),await words(sample))
  assert.deepEqual(marksOf(await plain(output)),[])
})

test('Reverse drags and page edges round outwards and invalid boxes fail closed',()=>{
  const box=rectangle(1,{x:.7,y:1.2},{x:-.3,y:.3})
  assert.deepEqual(pixels(box,100,100),{x:0,y:29,endX:71,endY:100})
  assert.throws(()=>pixels({...box,left:.9},100,100),/verify/)
  assert.throws(()=>pixels({...box,top:NaN},100,100),/verify/)
})

const rect={page:1,left:.25,top:.25,right:.75,bottom:.75}
const pageData={width:20,height:12,pageWidth:600,pageHeight:360,rgba:new Uint8ClampedArray(20*12*4).fill(255)}
test('Transparent hidden colour is discarded and masked data is zero before encoding',()=>{
  const rgba=pageData.rgba.slice()
  rgba.set([19,38,42,0],0)
  const rgb=maskedRGB(rgba,20,12,[rect])
  assert.deepEqual([...rgb.slice(0,3)],[255,255,255])
  assert.deepEqual([...rgb.slice(390,393)],[0,0,0])
})

test('Redacted output has only RGB pages, verified black pixels and no copied text or annotations',async()=>{
  const writer=await redactionWriter(2,[rect])
  writer.append({...pageData,number:1})
  writer.append({...pageData,number:2})
  const bytes=await writer.finish()
  const doc=await plain(bytes)
  assert.deepEqual(await words(bytes),['',''])
  assert.equal(doc.catalog.has(name('AcroForm')),false)
  assert.equal(doc.catalog.has(name('Names')),false)
  assert.equal(doc.context.trailerInfo.Info,undefined)
  for (const [index,page] of doc.getPages().entries()) {
    assert.equal(page.node.Annots(),undefined)
    assert.deepEqual(page.getSize(),{width:600,height:360})
    const images=page.node.Resources().lookup(name('XObject'))
    assert.equal(images.keys().length,1)
    const image=images.lookup(name('PageImage'))
    assert.equal(String(image.dict.get(name('ColorSpace'))),'/DeviceRGB')
    const data=decodePDFRawStream(image).decode()
    for(let y=0;y<12;y++)for(let x=0;x<20;x++){
      const black=index===0 && y>=2 && y<10 && x>=4 && x<16
      assert.equal(data[3*(y*20+x)],black?0:255)
    }
  }
})

test('Invalid page, empty selection, incomplete rendering and wrong page order are rejected',async()=>{
  await assert.rejects(redactionWriter(1,[]),/verify/)
  await assert.rejects(redactionWriter(1,[{...rect,page:2}]),/verify/)
  const writer=await redactionWriter(2,[rect])
  assert.throws(()=>writer.append({...pageData,number:2}),/verify/)
  writer.append({...pageData,number:1})
  await assert.rejects(writer.finish(),/verify/)
})

test('Rotation and crop survive property editing and watermark removal',async()=>{
  const doc=await plain(sample)
  doc.getPage(0).setRotation(degrees(90))
  doc.getPage(0).setCropBox(23,44,350,480)
  const data=await sampleMarks(await doc.save())
  const found=marksOf(await plain(data))
  const result=await revise(data,'erase',{owned:true,selected:found.map(m=>m.id)})
  const final=await revise(result,'metadata',{fields:{Author:'Test only'}})
  const page=(await plain(final)).getPage(0)
  assert.equal(page.getRotation().angle,90)
  assert.deepEqual(page.getCropBox(),{x:23,y:44,width:350,height:480})
})

test('A Unicode passphrase opens consistently in both local readers',async()=>{
  const phrase='नमस्ते Example'
  const encrypted=await protect(sample,phrase,phrase)
  assert.deepEqual(await words(encrypted,phrase),await words(sample))
  assert.deepEqual(await words(await unlock(encrypted,phrase)),await words(sample))
})

test('Separate tagged streams from another producer can be removed without an app tag',async()=>{
  const doc=await plain(marked)
  for (const p of doc.getPages()) {
    for (const ref of p.node.Contents().asArray()) doc.context.lookup(ref).dict.delete(name('PFWatermark'))
  }
  const bytes=await doc.save()
  const found=marksOf(await plain(bytes))
  assert.equal(found.length,2)
  assert.ok(found.every(m=>m.label==='Tagged watermark'))
  const out=await revise(bytes,'erase',{selected:found.map(m=>m.id),owned:true})
  assert.deepEqual(await words(out),await words(sample))
})
