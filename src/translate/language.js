// A broken PDF font map can return boxes, control codes or nonsense.
// When no Hindi is visible to the reader, compare it with a local OCR pass.
export const hasHindi = value => /[\u0904-\u0939\u0958-\u0961\u0972-\u097f]/u.test(value)

export function brokenMap(text) {
  return /[\ufffd\u0000-\u0008\u000e-\u001f\ue000-\uf8ff\u25a1]|\(cid:\d+\)|\?{3,}/iu.test(text) ||
    /(?:^|\s)[\u093e-\u094d]/u.test(text)
}

export function needsOCR(text, mode) {
  return mode==='scan' || (mode==='auto' && (!hasHindi(text) || brokenMap(text)))
}

export function sourceFor(native, scan, mode) {
  const text=native.trim(), optical=scan?.text.trim()
  const keep=mode!=='scan' && text && !brokenMap(text) &&
    (!optical || (hasHindi(text) ? !hasHindi(optical) : !hasHindi(optical) || scan.confidence<45))
  if (!scan || keep) return {source:text, method:'PDF text'}
  return {source:optical || '', method:'Hindi OCR', confidence:Math.round(scan.confidence)}
}

// Preserve line boundaries and standalone non-Hindi runs. Keep each inference
// well inside the Marian encoder context, including on unpunctuated scans.
export function pieces(text) {
  const parts=[]
  for (const line of text.replace(/\r\n?/g,'\n').split('\n')) {
    if (parts.length) parts.push({value:'\n'})
    const sentences=line.split(/(?<=[।॥!?])\s*|(?<=\.)\s+/u)
    let first=true
    for (const sentence of sentences) {
      let remaining=sentence.trim()
      while (remaining) {
        let end=remaining.length
        if (end>240) {
          const split=remaining.lastIndexOf(' ',240)
          end=split>80 ? split : 240
          if (/[\ud800-\udbff]/.test(remaining[end-1])) end--
        }
        const value=remaining.slice(0,end).trim()
        if (!first) parts.push({value:' '})
        parts.push({value, translate:hasHindi(value)})
        remaining=remaining.slice(end).trimStart()
        first=false
      }
    }
  }
  return parts
}

// OCR sometimes inserts an invisible joiner into a Hindi consonant pair.
// Remove it only for inference. Keep the editable source exactly as read.
export const modelInput=text=>text.replace(/([\u0900-\u097f])[\u200c\u200d\ufeff]+(?=[\u0900-\u097f])/gu,'$1')

export async function translateText(input,engine,progress=()=>{}) {
  const chunks=pieces(input)
  const total=chunks.filter(c=>c.translate).length
  let done=0, english=''
  for (const part of chunks) {
    if (!part.translate) {english+=part.value; continue}
    progress(++done,total)
    const inputText=modelInput(part.value)
    const ids=engine.tokenizer(inputText,{truncation:false}).input_ids
    if (ids.dims[1]>500) throw new Error('Split the long sentence into shorter lines in the Hindi box and try again.')
    const [result]=await engine(inputText,{
      num_beams:2, do_sample:false, no_repeat_ngram_size:3,
      max_new_tokens:Math.min(500,Math.max(64,ids.dims[1]*3+16))
    })
    const output=result?.translation_text?.trim()
    if (!output) throw new Error('A line produced no English. Check the Hindi and translate the page again.')
    english+=output
  }
  return english.trim()
}

export function statusFor(row) {
  if (row.basedOn!==row.source) return 'Source changed'
  if (!row.source.trim() && !row.english.trim()) return 'No text found'
  if (!row.english.trim()) return 'Needs translation'
  if (row.edited) return 'Edited'
  return hasHindi(row.source) ? 'Translated' : 'Copied as read'
}

export function ready(rows) {
  return rows.some(r=>r.english.trim()) && rows.every(r=>
    r.source===r.basedOn && (!r.source.trim() || !!r.english.trim()))
}

export const title='Machine translation'
export const label=row=>'Source page '+row.number
export const body=row=>row.english.trim() || '[No text recognised on this page.]'

export function plainText(rows) {
  if (!ready(rows)) throw new Error('Check the English for each changed page before exporting.')
  return title+' - Hindi to English\n\n'+rows.map(row=>label(row)+'\n'+body(row)).join('\n\n')+'\n'
}
