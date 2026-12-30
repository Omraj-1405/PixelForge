import {unpack,wordBytes,csvRows} from './documents'
self.onmessage=({data:d})=>{
 try{
  const output=d.type==='word'?wordBytes(d.text,d.pictures):d.type==='csv'?csvRows(d.text,d.sep):unpack(d.bytes)
  self.postMessage({output})
 }catch(e){self.postMessage({error:e instanceof RangeError?'Document is too large for memory.':d.type==='csv'?e.message:'Could not process this file. Check the file type, password and document integrity.'})}
}
