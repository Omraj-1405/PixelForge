// Render one visible page at a time. Both the selection surface and this
// export use the full PDF.js viewport with the page's intrinsic rotation.
export async function readPixels(doc,number,dpi,signal,region,makeCanvas=()=>document.createElement('canvas')) {
  const page=await doc.getPage(number)
  const canvas=makeCanvas()
  const base=page.getViewport({scale:1})
  const viewport=page.getViewport({scale:dpi/72})
  const area=region || {left:0, top:0, right:1, bottom:1}
  const partW=area.right-area.left, partH=area.bottom-area.top
  const width=Math.ceil(viewport.width*partW),height=Math.ceil(viewport.height*partH)
  const sx=width/(viewport.width*partW),sy=height/(viewport.height*partH)
  let render
  const cancel=()=>render?.cancel()
  try {
    signal.throwIfAborted()
    if (![width,height,width*height*4].every(n=>Number.isSafeInteger(n) && n>0)) throw new RangeError()
    canvas.width=width
    canvas.height=height
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    if (!ctx || !width || !height || canvas.width!==width || canvas.height!==height) throw new RangeError()
    render=page.render({canvas,viewport,background:'white',
      transform:[sx,0,0,sy,-area.left*viewport.width*sx,-area.top*viewport.height*sy]})
    signal.addEventListener('abort',cancel,{once:true})
    await render.promise
    signal.throwIfAborted()
    const rgba=ctx.getImageData(0,0,width,height).data
    if (!rgba.length || rgba[3]!==255) throw new RangeError()
    return {width,height,pageWidth:base.width*partW,pageHeight:base.height*partH,rgba}
  } finally {
    signal.removeEventListener('abort',cancel)
    canvas.width=canvas.height=0
    page.cleanup()
  }
}
