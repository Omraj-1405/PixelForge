import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { ready, title, label, body } from './language.js'

// Wrap on words, and also split a single long URL so it stays on the page.
export function wrapText(text,width,measure) {
  const lines=[]
  for (const paragraph of text.replace(/\r\n?/g,'\n').split('\n')) {
    let line=''
    for (const word of paragraph.trim().split(/\s+/)) {
      const next=line ? line+' '+word : word
      if (measure(next)<=width) {line=next;continue}
      if (line) lines.push(line)
      line=''
      for (const letter of word) {
        if (line && measure(line+letter)>width) {lines.push(line);line=''}
        line+=letter
      }
    }
    lines.push(line)
  }
  return lines
}

export async function englishPDF(rows) {
  if (!ready(rows)) throw new Error('Review each changed page first.')
  const doc=await PDFDocument.create()
  doc.setTitle(title+' - Hindi to English')
  const font=await doc.embedFont(StandardFonts.Helvetica)
  const bold=await doc.embedFont(StandardFonts.HelveticaBold)
  const supported=new Set(font.getCharacterSet())
  for (const row of rows) {
    const content=body(row)
    const bad=Array.from(content).find(ch=>!/\s/.test(ch)&&!supported.has(ch.codePointAt(0)))
    if (bad) throw new Error('Source page '+row.number+' has a character outside the English PDF font ('+bad+'). Edit that character or choose Download TXT to keep all characters.')
    const lines=wrapText(content,495,s=>font.widthOfTextAtSize(s,12))
    let page, y
    for (const line of lines) {
      if (!page || y<64) {
        page=doc.addPage([595,842])
        page.drawText(title,{x:50,y:775,size:21,font:bold,color:rgb(.12,.16,.26)})
        page.drawText('Hindi to English    /    '+label(row),{x:50,y:752,size:11,font})
        page.drawLine({start:{x:50,y:734},end:{x:545,y:734},thickness:1,color:rgb(.76,.79,.85)})
        page.drawText(String(doc.getPageCount()),{x:50,y:35,size:10,font})
        y=706
      }
      if (line) page.drawText(line,{x:50,y,size:12,font,color:rgb(.10,.12,.16)})
      y-=19
    }
  }
  return doc.save()
}

// Image-only practice pages deliberately exercise the OCR path.
export async function scanPDF(images) {
  const doc=await PDFDocument.create()
  for (const bytes of images) {
    const img=await doc.embedPng(bytes)
    doc.addPage([480,310]).drawImage(img,{x:0,y:0,width:480,height:310})
  }
  return doc.save()
}
