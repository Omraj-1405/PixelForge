// Read common JPEG/TIFF fields locally. Never follow pointers outside the segment.
export function cameraInfo(bytes){
 try{
  let at=0,end=bytes.length
  if(bytes[0]===255&&bytes[1]===216){
   let n=2
   while(n+10<bytes.length&&bytes[n]===255){
    const len=bytes[n+2]*256+bytes[n+3]
    if(len<2||n+len+2>bytes.length)break
    if(bytes[n+1]===225&&String.fromCharCode(...bytes.subarray(n+4,n+8))==='Exif'){at=n+10;end=n+len+2;break}
    n+=2+len
   }
  }
  const v=new DataView(bytes.buffer,bytes.byteOffset+at,end-at)
  const le=v.getUint16(0)===0x4949
  const u16=i=>v.getUint16(i,le),u32=i=>v.getUint32(i,le)
  if(u16(2)!==42)return {}
  const result={},names={271:'Maker',272:'Camera',274:'EXIF orientation',282:'X resolution',283:'Y resolution',305:'Software',306:'EXIF date',33434:'Exposure (s)',33437:'F number',34855:'ISO',36867:'Taken',37386:'Focal length (mm)',42036:'Lens'}
  function read(pos,root){
   const total=u16(pos)
   for(let i=0;i<total;i++){
    const p=pos+2+i*12,id=u16(p),type=u16(p+2),count=u32(p+4),start=u32(p+8)
    if(id===34665&&root)read(start,false)
    if(id===34853)result['Location tags']='GPS block present. Check before sharing.'
    if(!names[id])continue
    let value
    if(type===2&&count<=2048){
     const offset=at+(count>4?start:p+8)
     if(offset+count<=end)value=new TextDecoder().decode(bytes.subarray(offset,offset+count)).replace(/\0/g,'').trim()
    }else if(type===3&&count===1)value=u16(p+8)
    else if(type===5&&count===1&&u32(start+4))value=+(u32(start)/u32(start+4)).toFixed(6)
    if(value!==undefined)result[names[id]]=value
   }
  }
  read(u32(4),true)
  return result
 }catch{return {}}
}
