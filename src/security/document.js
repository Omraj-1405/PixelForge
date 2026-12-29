import { PDFName, PDFArray, PDFDict, PDFRawStream, PDFBool, PDFHexString, PDFString, decodePDFRawStream } from 'pdf-lib'
import { readDocument, editPDF } from '../edit/pdf.js'
import { newLayer } from '../edit/layout.js'
import { ToolError, rewrite } from './password.js'

const name=PDFName.of
const properties=['Title','Author','Subject','Keywords','Creator','Producer']
const readOptions={ updateFieldAppearances:false, useObjectStreams:true }

// Reset the whole Info dictionary and catalog XMP on save. Keeping the old
// XML packet could bring back values which the user just cleared.
export function propertiesOf(doc) {
  const info=doc.context.lookup(doc.context.trailerInfo.Info)
  const fields={}
  for (const key of properties) {
    const value=info instanceof PDFDict && info.lookup(name(key))
    fields[key]=value instanceof PDFString || value instanceof PDFHexString ? value.decodeText() : ''
  }
  const extra=info instanceof PDFDict ? info.keys().filter(k=>!properties.includes(k.decodeText())).map(k=>k.decodeText()) : []
  return {fields,extra,xmp:doc.catalog.has(name('Metadata'))}
}

function setProperties(doc,values) {
  const dict=doc.context.obj({})
  for (const key of properties) {
    const value=values[key] || ''
    if (typeof value!=='string' || value.includes('\0')) throw new ToolError('Check the '+key+' field.')
    if (value) dict.set(name(key),PDFHexString.fromText(value))
  }
  delete doc.context.trailerInfo.Info
  doc.catalog.delete(name('Metadata'))
  if (dict.keys().length) doc.context.trailerInfo.Info=doc.context.register(dict)
}

// Require a full, self-contained watermark. Never guess by colour, repeated
// words or position. Mixed page streams and ordinary graphics are skipped.
function streamKind(stream) {
  if (!(stream instanceof PDFRawStream)) return
  const filter=stream.dict.get(name('Filter'))
  if (filter && String(filter)!=='/FlateDecode') return
  if (stream.dict.has(name('DecodeParms'))) return
  try {
    const raw=decodePDFRawStream(stream).decode()
    if (raw.some(n=>n>126 || n<32 && ![9,10,12,13].includes(n))) return
    const source=new TextDecoder().decode(raw).trim()
    const bracket=source.match(/^\/Artifact\s*<<([^<>]*)>>\s*BDC\s+([\s\S]+?)\s+EMC$/)
    if (!bracket || !/\/Subtype\s*\/Watermark\b/.test(bracket[1])) return
    if (!/^(?:\s*\/(?:Type|Subtype)\s*\/[A-Za-z]+)+\s*$/.test(bracket[1])) return
    const body=bracket[2].trim()
    if (!/^q\s/.test(body) || !/\sQ$/.test(body) || /[()%]|\b(?:BMC|BDC|EMC|BI|ID|EI)\b/.test(body)) return
    let depth=0
    const tokens=body.split(/\s+/)
    for (const [i,token] of tokens.entries()) {
      if (token==='q') depth++
      if (token==='Q') depth--
      if (depth<0 || depth===0 && i<tokens.length-1) return
    }
    if (depth!==0) return
    const ours=stream.dict.get(name('PFWatermark'))===PDFBool.True
    return ours ? 'PixelForge watermark' : 'Tagged watermark'
  } catch { return undefined }
}

function refsOf(page,key) {
  const raw=page.node.get(name(key))
  const resolved=page.doc.context.lookup(raw)
  if (resolved instanceof PDFArray) return resolved.asArray()
  return raw && key==='Contents' ? [raw] : []
}

export function marksOf(doc) {
  const marks=[]
  for (const [index,page] of doc.getPages().entries()) {
    for (const key of ['Contents','Annots']) {
      for (const [slot,ref] of refsOf(page,key).entries()) {
        const object=doc.context.lookup(ref)
        let label
        if (key==='Contents') label=streamKind(object)
        else if (object instanceof PDFDict && String(object.get(name('Subtype')))==='/Watermark') {
          label='Watermark annotation'
        }
        if (label) marks.push({id:[index+1,key,slot].join('-'),page:index+1,key,slot,label})
      }
    }
  }
  return marks
}

function detach(doc,choices,owned) {
  if (!owned) throw new ToolError('Confirm that this is your own document.')
  const chosen=new Set(choices)
  const available=marksOf(doc)
  if (!chosen.size || available.filter(m=>chosen.has(m.id)).length!==chosen.size) {
    throw new ToolError('Choose a supported separate watermark in this PDF.')
  }
  // Replace page-local lists, leaving shared streams on other pages intact.
  const filtered=new Map()
  for (const mark of available) if (chosen.has(mark.id)) {
    const page=doc.getPage(mark.page-1)
    const group=mark.page+'-'+mark.key
    if (!filtered.has(group)) filtered.set(group,{page,key:mark.key,skip:new Set()})
    filtered.get(group).skip.add(mark.slot)
  }
  for (const {page,key,skip} of filtered.values()) {
    const keep=refsOf(page,key).filter((ref,index)=>!skip.has(index))
    page.node.set(name(key),doc.context.obj(keep))
  }
  return available.length-chosen.size
}

export async function revise(bytes,task,options,wasmUrl) {
  const doc=await readDocument(bytes)
  const count=doc.getPageCount()
  let remaining
  if (task==='metadata') setProperties(doc,options.fields)
  else if (task==='erase') remaining=detach(doc,options.selected,options.owned)
  else throw new ToolError('Unknown document operation.')
  // A full rewrite discards detached streams and old, unreferenced objects.
  const saved=await doc.save(readOptions)
  const out=await rewrite(saved,['--object-streams=generate','--remove-unreferenced-resources=yes'],wasmUrl)
  const check=await readDocument(out)
  if (check.getPageCount()!==count) throw new ToolError('The page count changed. No copy was created.')
  if (task==='metadata') {
    const now=propertiesOf(check)
    if (now.xmp || now.extra.length || properties.some(key=>now.fields[key] !== (options.fields[key]||''))) {
      throw new ToolError('Could not verify the saved properties. Try a plain PDF copy.')
    }
  } else if (marksOf(check).length!==remaining) {
    throw new ToolError('Could not verify the selected watermark removal. No copy was created.')
  }
  return out
}

export async function sampleMarks(bytes) {
  const count=(await readDocument(bytes)).getPageCount()
  return editPDF(bytes,[{...newLayer('water',1,count),text:'SAMPLE',opacity:38}])
}
