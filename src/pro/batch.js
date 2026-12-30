import {convert,workerJob} from '../convert/jobs'
import {defaults} from '../convert/helpers'
import {previewFile,friendlyError,formatSize} from '../lib/pdf'
import {initialOptions,pageList,planJob} from '../lib/organise'
import {runJob} from '../lib/runJob'
import {exportPDF} from '../special/client'
import {defaultOptions} from '../special/settings'
import {resultName} from './queue'

export async function processOne(file,number,opts,signal,progress) {
  const {kind,range,angle,language,level}=opts
  const source=await previewFile(file,signal)
  try {
    let output,note
    if(kind==='compress'||kind==='text') {
      const result=await convert(kind,[source],pageList(source.count),{...defaults,level},signal,progress)
      output=result.file||result.files[0]
      if(kind==='compress'&&result.unchanged) note='Already smaller or equal · original kept'
      if(result.blank?.length) note='No selectable text on page '+result.blank.join(', ')
    } else if(kind==='ocr'||kind==='scan') {
      const result=await exportPDF(kind,[source],{...defaultOptions(kind),language},signal,progress)
      output=result.files[0]
      const missing=result.readings.filter(r=>!r.text.trim())
      if(missing.length) note='No text recognised on page '+missing.map(p=>p.number).join(', ')
    } else {
      const options=initialOptions(kind,source.count)
      const plan=planJob(kind,[source],{...options,angle,range:range.trim()||options.range})
      const result=await runJob([source],plan,signal,(a,b)=>progress('Writing page '+a+' of '+b))
      output=result.files[0]
    }
    signal.throwIfAborted()
    const fileOut=new File([output],resultName(output,number),{type:kind==='text'?'text/plain;charset=utf-8':'application/pdf'})
    if(kind!=='text'){
      progress('Checking the PDF output…')
      const checked=await previewFile(fileOut,signal)
      await checked.close()
    }
    return {output:fileOut,message:formatSize(file.size)+' → '+formatSize(fileOut.size)+(note?' · '+note:'')}
  } catch(err){
    throw new Error(friendlyError(err,err.message||'Could not finish this PDF.'))
  } finally {await source.close().catch(()=>{})}
}

export async function archive(files,signal,progress) {
  const bytes=await workerJob('zip',files,{},signal,()=>progress('Packing '+files.length+' results…'))
  return new File([bytes],'batch-results.zip',{type:'application/zip'})
}
