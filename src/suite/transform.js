import {render,dimensions,maskStroke,repair,bmp,iconBytes,mime,grow,density} from './pixels.js'

export async function bitmap(file){
 if(!file?.size)throw Error('Choose a non-empty image.')
 if(/\.tiff?$/i.test(file.name)){
   const {default:u}=await import('utif'),bytes=await file.arrayBuffer()
   const [page]=u.decode(bytes);u.decodeImage(bytes,page)
   return createImageBitmap(new ImageData(new Uint8ClampedArray(u.toRGBA8(page)),page.width,page.height))
 }
 try{
  if(!/\.(jpe?g|png|webp|bmp|gif|ico|avif)$/i.test(file.name))throw Error()
  return await createImageBitmap(file)
 }catch{throw Error('Cannot read '+file.name+'. Choose a supported, undamaged photo.')}
}
async function encode(canvas,format,quality){
 const type=mime(format)
 if(format==='ICO'){
   const side=256,k=Math.min(side/canvas.width,side/canvas.height)
   const icon=render(null,side,side),w=canvas.width*k,h=canvas.height*k
   icon.getContext('2d').drawImage(canvas,(side-w)/2,(side-h)/2,w,h)
   return iconBytes(await encode(icon,'PNG',1),side)
 }
 if(['GIF','TIFF','BMP','AVIF'].includes(format)){
  const {width:w,height:h}=canvas,img=canvas.getContext('2d').getImageData(0,0,w,h)
  if(format==='BMP')return bmp(img)
  if(format==='GIF'){
    const {GIFEncoder,quantize,applyPalette}=await import('gifenc')
    const palette=quantize(img.data,256),gif=GIFEncoder()
    gif.writeFrame(applyPalette(img.data,palette),w,h,{palette})
    gif.finish();return gif.bytes()
  }
  if(format==='TIFF')return new Uint8Array((await import('utif')).default.encodeImage(img.data,w,h))
  const {default:avif}=await import('@jsquash/avif/encode.js')
  return new Uint8Array(await avif(img,{quality:Math.round(quality*100),speed:7}))
 }
 const blob=canvas.convertToBlob?await canvas.convertToBlob({type,quality}):await new Promise(r=>canvas.toBlob(r,type,quality))
 if(!blob||blob.type!==type)throw Error('This format is unavailable in your browser. Try PNG.')
 return new Uint8Array(await blob.arrayBuffer())
}
export async function processPhoto(file,id,o,cutout){
 const format=id==='increase'?(/\.png$/i.test(file.name)?'PNG':'JPEG'):o.format
 const name=file.name.replace(/\.[^.]+$/,'')+'-'+id+'.'+(format==='JPEG'?'jpg':format.toLowerCase())
 const done=data=>new File([data],name,{type:mime(format)})
 const im=cutout||await bitmap(file)
 const w=im.width,h=im.height
 try{
  if(id==='increase'){
   const data=new Uint8Array(await file.arrayBuffer())
   if(!(format==='PNG'?data[0]===137&&data[1]===80:data[0]===255&&data[1]===216))throw Error('Choose an original JPEG or PNG.')
   return done(grow(data,format,o.target,o.mode,o.upper))
  }
  let W=w,H=h,sx=0,sy=0,sw=w,sh=h,theta=0
  if(id==='resize'||id==='passport'){
    ;[W,H]=dimensions(o)
    if(id==='passport'){
      const scale=Math.max(W/w,H/h)*o.scale
      sw=W/scale;sh=H/scale;sx=(w-sw)*o.fx/100;sy=(h-sh)*o.fy/100
    }else if(o.fit==='Crop'){
      const scale=Math.max(W/w,H/h)
      sw=W/scale;sh=H/scale;sx=(w-sw)/2;sy=(h-sh)/2
    }
  }
  if(id==='turn'){
   theta=o.angle*Math.PI/180
   const a=Math.abs(Math.cos(theta)),b=Math.abs(Math.sin(theta))
   W=Math.ceil(w*a+h*b-1e-7);H=Math.ceil(w*b+h*a-1e-7)
  }
  if(id==='trim'){
   const [x,y,a,b]=o.area
   if(!(a>0&&b>0&&x>=0&&y>=0&&x+a<=1.00001&&y+b<=1.00001))throw Error('Choose a rectangle inside the image.')
   sx=x*w;sy=y*h;sw=w*a;sh=h*b;W=Math.max(1,Math.round(sw));H=Math.max(1,Math.round(sh))
  }
  const c=render(null,W,H),ctx=c.getContext('2d')
  const matte=(id==='passport' || (id==='background'&&o.bg==='Solid colour'))?o.colour:
    ['JPEG','BMP','GIF'].includes(format)?'#ffffff':null
  if(matte){ctx.fillStyle=matte;ctx.fillRect(0,0,W,H)}
  ctx.save()
  if(id==='turn'){ctx.translate(W/2,H/2);ctx.rotate(theta);ctx.scale(o.flipX?-1:1,o.flipY?-1:1);ctx.drawImage(im,-w/2,-h/2)}
  else ctx.drawImage(im,sx,sy,sw,sh,0,0,W,H)
  ctx.restore()
  if(id==='clean'||id==='grey'||(id==='background'&&!cutout)){
   const image=ctx.getImageData(0,0,W,H),p=image.data
   if(id==='clean'){
    const m=render(null,W,H).getContext('2d')
    for(const mark of o.marks)maskStroke(m,mark,W,H,'white')
    const pixels=m.getImageData(0,0,W,H).data
    repair(p,Uint8Array.from({length:W*H},(_,i)=>pixels[4*i+3]?1:0),W,H)
   }else if(id==='grey'){
    for(let i=0;i<p.length;i+=4)p[i]=p[i+1]=p[i+2]=p[i]*.299+p[i+1]*.587+p[i+2]*.114
   }else{
    const j=(Math.min(W-1,Math.floor(o.fx*W/100))+Math.min(H-1,Math.floor(o.fy*H/100))*W)*4
    const [r,g,b]=p.slice(j,j+3)
    for(let i=0;i<p.length;i+=4){
     const distance=Math.hypot(p[i]-r,p[i+1]-g,p[i+2]-b)
     p[i+3]*=Math.min(1,Math.max(0,(distance-o.tolerance)/12))
    }
   }
   ctx.putImageData(image,0,0)
   if(matte){ctx.globalCompositeOperation='destination-over';ctx.fillStyle=matte;ctx.fillRect(0,0,W,H)}
  }
  const save=async(canvas,q)=>density(await encode(canvas,format,q),format,o.dpi)
  let bytes=await save(c,o.quality/100)
  if(o.target>0&&['squeeze','resize','passport'].includes(id)){
    const goal=o.target*1024
    if(!Number.isFinite(goal)||goal<1)throw Error('Enter a positive target size.')
    let tmp=c
    for(let step=0;bytes.length>goal&&step<12;step++){
      let lo=.04,hi=o.quality/100
      for(let i=0;i<7&&format!=='PNG';i++){
        const q=(lo+hi)/2,test=await save(tmp,q)
        if(test.length<=goal){bytes=test;lo=q}
        else {hi=q;if(test.length<bytes.length)bytes=test}
      }
      if(id!=='squeeze'||bytes.length<=goal||Math.min(tmp.width,tmp.height)<=8)break
      const ratio=Math.min(.86,Math.sqrt(goal/bytes.length)*.96)
      tmp=render(c,Math.max(1,Math.floor(tmp.width*ratio)),Math.max(1,Math.floor(tmp.height*ratio)))
      bytes=await save(tmp,o.quality/100)
    }
    if(bytes.length>goal)throw Error('Cannot reach that limit at these dimensions. Choose JPEG, fewer pixels or a higher target.')
  }
  return done(bytes)
 }finally{im.close()}
}
