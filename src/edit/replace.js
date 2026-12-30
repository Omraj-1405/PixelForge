// Change only simple, self-contained text runs. This is a narrow reader,
// not a general PDF parser. Unknown encodings and layout commands are skipped.
import { PDFArray, PDFDict, PDFName, PDFRawStream, decodePDFRawStream } from 'pdf-lib'
import { fonts,lengthOf } from './layout.js'

const name = PDFName.of
const basicFont = /^(Helvetica|Times|Courier)(-Roman|-Bold|-Italic|-Oblique|-BoldItalic|-BoldOblique)?$/
const number = /^[-+]?(?:\d*\.?\d+|\d+\.)$/
const clean = /^[\x20-\x7e]+$/

function fontFor(page, key) {
  const fonts = page.node.Resources()?.lookupMaybe(name('Font'),PDFDict)
  const font = fonts?.lookupMaybe(name(key.slice(1)),PDFDict)
  if (!font || String(font.get(name('Subtype'))) !== '/Type1') return
  if (['Widths','ToUnicode','FontDescriptor','FirstChar','LastChar'].some(k=>font.has(name(k)))) return
  const encoding = font.get(name('Encoding'))
  if (String(encoding) !== '/WinAnsiEncoding') return
  const face = String(font.get(name('BaseFont'))).slice(1)
  if (basicFont.test(face)) return face
}

function textToken(token) {
  if (token.startsWith('(')) return token.slice(1,-1).replace(/\\([\\()])/g,'$1')
  if (!/^<(?:[0-9a-f]{2})+>$/i.test(token)) return ''
  return token.slice(1,-1).replace(/../g,pair=>String.fromCharCode(parseInt(pair,16)))
}

function candidates(source, page, streamIndex) {
  // Reject binary data, inline images, compound strings and marked content.
  if (/[^\x09\x0a\x0c\x0d\x20-\x7e]/.test(source)) return []
  const lexer = /\s+|\[|\]|%[^\n\r]*|<[a-f\d\s]*>|\((?:[^()\\]|\\[()\\])*\)|\/[^\s()[\]<>%/]+|[^\s()[\]<>%/]+/igy
  const found = []
  let block = null, begin, match, previous = 0
  while ((match = lexer.exec(source))) {
    previous = lexer.lastIndex
    const token = match[0]
    if (/^\s|^%/.test(token)) continue
    if (['BI','ID','EI','BDC','BMC','EMC','Tc','Tw','Tz','Tr','Ts'].includes(token)) return []
    if (token === 'BT') {
      if (block) return []
      block = [];begin=match.index
    } else if (token === 'ET') {
      if (!block) return []
      const value = parseBlock(block,page)
      if (value) found.push({ ...value, begin,after:previous, key:streamIndex+'-'+value.start, streamIndex })
      block = null
    } else if (block) block.push({ value:token, start:match.index, end:previous })
  }
  return previous === source.length && !block ? found : []
}

function parseBlock(tokens,page) {
  let font, size, position, value
  let args = []
  for (const token of tokens) {
    const op = token.value
    if (number.test(op) || /^[(</]/.test(op)) { args.push(token); continue }
    const numeric = args.every(t=>number.test(t.value))
    const numbers = args.map(t=>Number(t.value))
    if (op === 'Tf' && !font && args.length === 2 && args[0].value.startsWith('/')) {
      font = fontFor(page,args[0].value)
      size = numbers[1]
      if (!font || !(size > 0 && Number.isFinite(size))) return
    } else if (op === 'Tm' && !position && numeric && args.length === 6 &&
      numbers.slice(0,4).join() === '1,0,0,1') position = true
    else if (op === 'Td' && !position && numeric && args.length === 2) position = true
    else if (op === 'Tj' && font && position && args.length === 1 && !value) {
      const text = textToken(args[0].value)
      if (!text.trim() || !clean.test(text)) return
      value = { text, font, size, start:args[0].start, end:args[0].end, width:lengthOf(text,font,size) }
    } else if (op === 'T*' && value && !args.length) {
      // A trailing line feed is common for individual pdf-lib text objects.
    } else if (!numeric || !['rg','g','k','TL'].includes(op) || value) return
    args = []
  }
  return !args.length && value
}

function sources(page) {
  const content = page.node.Contents()
  const refs = content instanceof PDFArray ? content.asArray() : [page.node.get(name('Contents'))]
  const info = new Map()
  for (const [index,ref] of refs.entries()) {
    const stream = page.doc.context.lookup(ref)
    if (!(stream instanceof PDFRawStream) || stream.dict.has(name('DecodeParms'))) continue
    const filter = stream.dict.get(name('Filter'))
    if (filter && String(filter) !== '/FlateDecode') continue
    try {
      const raw = decodePDFRawStream(stream).decode()
      // A byte-for-byte ASCII round trip is required before changing a stream.
      if (raw.some(b=>b>127)) continue
      const text = new TextDecoder().decode(raw)
      const runs = candidates(text,page,index)
      if (runs.length) info.set(index,{ text, runs })
    } catch { /* Keep unfamiliar streams untouched. */ }
  }
  return { refs, info }
}

export function inspectText(page) {
  try { return [...sources(page).info.values()].flatMap(s=>s.runs) }
  catch { return [] }
}

export function validateChange(run, text) {
  if (!run || !clean.test(text) || !text.trim()) throw new Error('Use one line of plain English letters, numbers or punctuation.')
  if (lengthOf(text,run.font,run.size) > run.width + .01) throw new Error('Choose shorter text so it fits in the original space.')
}

export async function replaceText(page, changes) {
  const { refs, info } = sources(page)
  const copies = [...refs]
  const pending = new Map(changes.map(c=>[c.key,c]))
  if (pending.size !== changes.length) throw new Error('The same text was edited twice. Undo the last change.')
  for (const [index,{ text,runs }] of info) {
    let result = text
    for (const run of runs.reverse()) {
      const edit = pending.get(run.key)
      if (!edit) continue
      if (edit.original !== run.text) throw new Error('This text has changed. Reopen the document.')
      const style=edit.style||{},size=style.size??run.size,font=style.font||run.font
      if(!Number.isFinite(size)||size<=0||size>run.size||!(font===run.font||fonts.includes(font)))throw Error('Choose a supported font and size.')
      if(!style.remove)validateChange({...run,font,size},edit.text)
      const replacement=style.remove?'':edit.text
      const hex = Array.from(replacement,c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('')
      let prefix=''
      if(!style.remove){
        if(size!==run.size||font!==run.font){
          const face=await page.doc.embedFont(font)
          const key=page.node.newFontDictionary('Edited',face.ref)
          prefix+=key.toString()+' '+size.toFixed(4)+' Tf '
        }
        if(style.color){
          if(!/^#[0-9a-f]{6}$/i.test(style.color))throw Error('Choose a valid colour.')
          prefix+=[1,3,5].map(i=>(parseInt(style.color.slice(i,i+2),16)/255).toFixed(4)).join(' ')+' rg '
        }
        const shift=(run.width-lengthOf(replacement,font,size))*(style.align==='Right'?1:style.align==='Centre'?.5:0)
        if(shift)prefix+=shift.toFixed(4)+' 0 Td '
      }
      // Wrap only this complete text object so formatting cannot leak to the next line.
      const block=result.slice(run.begin,run.start)+prefix+'<'+hex+'>'+result.slice(run.end,run.after)
      result=result.slice(0,run.begin)+(prefix?'q '+block+' Q':block)+result.slice(run.after)
      pending.delete(run.key)
    }
    if (result !== text) {
      const context = page.doc.context
      copies[index] = context.register(context.flateStream(new TextEncoder().encode(result)))
    }
  }
  if (pending.size) throw new Error('The original text cannot be changed safely here.')
  // A page may share a stream or an array with other pages. Leave those alone.
  page.node.set(name('Contents'),page.doc.context.obj(copies))
}
