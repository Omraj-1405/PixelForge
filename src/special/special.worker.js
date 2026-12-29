import { writer } from './write.js'
import { sampleLabels } from './samples.js'

// Each job owns this worker. Request one bitmap at a time to limit memory use.
let output, total, index=0
self.onmessage=async ({data})=>{
  try {
    if (data.task==='sample') {
      self.postMessage({result:{files:await sampleLabels()}})
      return
    }
    if (data.task==='start') {
      total=data.total
      output=await writer(data.kind,data.opts,total)
    } else {
      await output.add(data.image,data.number,data.ocr)
      index++
    }
    if (index<total) self.postMessage({index})
    else {
      self.postMessage({progress:'Preparing the download…'})
      const result=await output.finish()
      const transfers=(result.files||[]).map(file=>file.bytes.buffer)
      if (result.zip) transfers.push(result.zip.buffer)
      self.postMessage({result},transfers)
    }
  } catch (err) {
    self.postMessage({error:err instanceof RangeError ?
      'This job needs more memory. Choose fewer pages or a lower resolution.' :
      'Could not assemble the result. Try one page at a time or choose a fresh PDF.'})
  }
}
