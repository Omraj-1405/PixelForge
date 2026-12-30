// Keep each transfer below the 25 MiB Cloudflare Pages asset limit.
// Concatenate the exact public model bytes in the translation worker.
export const lengths={
  'onnx/decoder_model_merged_quantized.onnx':58213820,
  'onnx/encoder_model_quantized.onnx':50916254
}
export const blockSize=16 * 1024 * 1024
export function parts(file) {
  if(!Object.hasOwn(lengths,file))return [file]
  return Array.from({length:Math.ceil(lengths[file]/blockSize)},(_,i)=>file+'.part'+i+'.bin')
}

export function modelCache(root,fetchPart=fetch) {
  const records=new Map(Object.keys(lengths).map(file=>[new URL(file,root).href,file]))
  // Transformers.js accepts custom read-only responses. All requests other
  // than the two model weights use its normal same-site file reader.
  return {
    async match(url) {
      const file=records.get(String(url))
      if(!file)return undefined
      const bytes=new Uint8Array(lengths[file])
      let offset=0
      for(const part of parts(file)) {
        const response=await fetchPart(new URL(part,root).href)
        if(!response.ok)throw Error('Missing translation file')
        const data=new Uint8Array(await response.arrayBuffer())
        if(data.length!==Math.min(blockSize,bytes.length-offset))throw Error('Incomplete translation file')
        bytes.set(data,offset)
        offset+=data.length
      }
      return new Response(bytes,{headers:{'Content-Type':'application/octet-stream','Content-Length':String(bytes.length)}})
    },
    async put() {} // Service worker storage is opt-in. Never save documents here.
  }
}
