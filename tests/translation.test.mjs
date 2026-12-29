import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {env,pipeline} from '@huggingface/transformers'
import {PDFDocument} from 'pdf-lib'
import {modelFiles,runtimeFiles} from '../scripts/translation-files.mjs'
import {findTools,toolPath,tools} from '../src/data/tools.js'
import {modelInput,hasHindi,brokenMap,needsOCR,sourceFor,pieces,translateText,ready,statusFor,plainText} from '../src/translate/language.js'
import {englishPDF,wrapText} from '../src/translate/output.js'

const example='नई दिल्ली भारत की राजधानी है।'
const draft={number:3,source:example,basedOn:example,english:'New Delhi is the capital of India.'}
const file=name=>readFileSync(name)
test('Hindi tool is reachable from the catalogue and PDF viewer',()=>{
  assert.equal(toolPath(findTools('हिंदी')[0]),'/translate/hi-en')
  assert.equal(new Set(tools.map(toolPath)).size,25)
  assert.match(file('src/pages/Preview.jsx').toString(),/\/translate\/hi-en/)
})

test('Detect blank scans and several broken character maps, respect both overrides',()=>{
  for(const text of ['', '    ', 'à¤¹à¤¿', 'भारत\uFFFD', 'ग\uE002ल', '(cid:28)', ' िस', 'abc']) {
    assert.ok(needsOCR(text,'auto'))
    assert.ok(!needsOCR(text,'text'))
  }
  assert.ok(hasHindi(example))
  assert.ok(!brokenMap(example))
  assert.ok(!needsOCR(example,'auto'))
  assert.ok(needsOCR(example,'scan'))
  assert.ok(!hasHindi('Ref २०२६'))
})

test('Keep good English text, use Hindi OCR on missing or damaged fonts',()=>{
  const scan={text:example,confidence:92.1}
  assert.equal(sourceFor('Ref 9',{text:'Ref g',confidence:90},'auto').source,'Ref 9')
  assert.equal(sourceFor('garbled',scan,'auto').source,example)
  assert.equal(sourceFor('पुराना',scan,'scan').method,'Hindi OCR')
  assert.equal(sourceFor('x\uFFFD',scan,'auto').confidence,92)
  assert.equal(sourceFor(example,null,'text').method,'PDF text')
  assert.equal(sourceFor('',{text:'',confidence:0},'scan').source,'')
})

test('OCR joiners in Hindi words are normalised only for translation',()=>{
  assert.equal(modelInput('नई दिल्\u200dली भारत की राजधानी है।'),example)
  assert.equal(modelInput('ID\u200d27'),'ID\u200d27')
})

test('Page-count button and read options use the number of selected pages',()=>{
  assert.match(file('src/translate/Translate.jsx').toString(),/countLabel\(numbers\.length\)/)
})

test('Segmentation keeps distant words, punctuation and whole non-Hindi lines',async()=>{
  const source=('हिन्दी '.repeat(200)+'अन्त।').trim()
  const fragments=pieces(source)
  assert.ok(fragments.length>4)
  assert.equal(fragments.map(p=>p.value).join(''),source)
  assert.ok(fragments.every(p=>p.value.length<=240))
  assert.equal(await translateText('ID 357\nA-12, Delhi\n\nNext line'), 'ID 357\nA-12, Delhi\n\nNext line')
  assert.equal(pieces('एक।दो! तीन?').filter(p=>p.translate).length,3)
})

test('Failures do not masquerade as successful translations',async()=>{
  const empty=()=>[{translation_text:''}]
  empty.tokenizer=()=>({input_ids:{dims:[1,3]}})
  await assert.rejects(translateText(example,empty),/no English/)
  empty.tokenizer=()=>({input_ids:{dims:[1,510]}})
  await assert.rejects(translateText(example,empty),/shorter lines/)
})

test('Stale source edits block export until reviewed',()=>{
  const changed={...draft,source:'भारत'}
  assert.equal(statusFor(changed),'Source changed')
  assert.equal(ready([changed]),false)
  assert.throws(()=>plainText([changed]),/changed/)
  assert.ok(!ready([{...draft,english:''}]))
  assert.equal(statusFor({...draft,edited:true}),'Edited')
  assert.ok(ready([draft]))
})

test('English exports are marked and pages without text are explicit',async()=>{
  const rows=[draft,{number:8,source:'',english:'',basedOn:''}]
  const txt=plainText(rows)
  assert.match(txt,/^Machine translation.*\n\nSource page 3\nNew Delhi/)
  assert.match(txt,/Source page 8\n\[No text/)
  const doc=await PDFDocument.load(await englishPDF(rows))
  assert.match(doc.getTitle(),/Machine translation/)
  assert.equal(doc.getPageCount(),2)
  assert.equal(ready(rows.slice(1)),false)
})

test('Unsupported corrections keep all Unicode in TXT and show a PDF error',async()=>{
  const rows=[{...draft,english:'Name भारत'}]
  assert.match(plainText(rows),/भारत/)
  await assert.rejects(englishPDF(rows),/page 3.*TXT/)
})

test('Long paragraphs and single unbroken tokens fit the English page',async()=>{
  const lines=wrapText('first\n0123456789 last',5,s=>s.length)
  assert.deepEqual(lines,['first','01234','56789','last'])
  const doc=await PDFDocument.load(await englishPDF([{...draft,english:('This is a long line. '.repeat(9)+'\n').repeat(50)}]))
  assert.ok(doc.getPageCount()>2)
})

test('The local model is pinned and the runtime matches the installed package byte-for-byte',()=>{
  for(const [name,hash] of Object.entries(modelFiles)) {
    assert.equal(createHash('sha256').update(file('public/models/hi-en/'+name)).digest('hex'),hash)
  }
  for (const name of runtimeFiles) {
    assert.ok(file('public/runtime/'+name).equals(file('node_modules/@huggingface/transformers/dist/'+name)))
  }
})

test('Run real local OPUS-MT inference on Hindi, preserving a reference line',async()=>{
  env.allowRemoteModels=false
  env.localModelPath='./public/models/'
  env.useFSCache=false
  const engine=await pipeline('translation','hi-en',{dtype:'q8',local_files_only:true})
  try {
    const progress=[]
    const output=await translateText('Ref 34\nनई दिल्\u200dली भारत की राजधानी है।\nभारत एक सुन्दर देश है।',engine,(...args)=>progress.push(args))
    assert.match(output,/^Ref 34\nNew Delhi is the capital of India\.\nIndia is a beautiful country\./i)
    assert.deepEqual(progress,[[1,2],[2,2]])
  } finally {await engine.dispose()}
})
