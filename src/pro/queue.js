import {fileStem} from '../convert/helpers.js'

export const operations=[
  ['compress','Compress PDF','Keep the original if it is already smaller.'],
  ['rotate','Rotate pages','Turn each selected page in every document.'],
  ['extract','Extract pages','Save the same selection from each PDF.'],
  ['remove','Remove pages','Discard selected pages from each PDF. Keep at least one page.'],
  ['text','Extract text','Save one UTF-8 text file per document. Scans may need OCR first.'],
  ['ocr','Searchable OCR','Recognise printed pages and save one searchable PDF per file.'],
  ['scan','Make scanned PDF','Create image-only PDFs with a light paper texture.']
]

export function resultName(file,number) {
  const stem=fileStem(file.name.replace(/\.txt$/i,''))
  return String(number).padStart(3,'0')+'-'+stem+(file.type.startsWith('text/')?'.txt':'.pdf')
}

// One open reader at a time. Report every file independently so a damaged
// document cannot throw away the files already processed.
export async function runQueue(rows,signal,work,report) {
  for (const [i,row] of rows.entries()) {
    signal.throwIfAborted()
    const progress=message=>{
      if(!signal.aborted) report(row.id,{state:'running',message})
    }
    progress('Checking PDF…')
    try {
      const result=await work(row.file,row.number??i+1,progress)
      signal.throwIfAborted()
      report(row.id,{...result,state:'ready'})
    } catch(error) {
      signal.throwIfAborted()
      report(row.id,{state:'failed',message:error.message || 'Could not process this file.'})
    }
  }
}
