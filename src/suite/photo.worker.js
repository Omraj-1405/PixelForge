import {processPhoto} from './transform'
self.onmessage=async({data})=>{
 try{
  const file=await processPhoto(data.file,data.id,data.opts,data.cutout)
  self.postMessage({file})
 }catch(e){self.postMessage({error:e instanceof RangeError?'Insufficient memory for this image. Try smaller dimensions.':e.message||'Cannot process this image.'})}
}
