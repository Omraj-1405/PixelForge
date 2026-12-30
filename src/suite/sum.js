// Standard PNG chunk checksum.
const table=Uint32Array.from({length:256},(_,i)=>{
 for(let k=0;k<8;k++)i=(i&1)?0xedb88320^(i>>>1):i>>>1
 return i
})
export function crc32(bytes){
 let n=0xffffffff
 for(const b of bytes)n=table[(n^b)&255]^(n>>>8)
 return (n^0xffffffff)>>>0
}
