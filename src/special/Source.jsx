import React, { useEffect, useRef, useState } from 'react'
import { PageControl, Sheet } from '../pages/Preview'
import { paintPage, friendlyError } from '../lib/pdf'
import { countLabel } from '../lib/organise'
import Icon from '../components/Icon'
import { regions, selection, placement, texture } from './settings'

// Preview just the visible page. A crop is measured in fractions of its width
// and height, so it follows any zoom, rotation or device pixel density.
function Paper({info,page,zoom,kind,opts,update,pan}) {
  const frame=useRef(null), holder=useRef(null), pointer=useRef(null)
  const [draft,setDraft]=useState(null)
  const [error,setError]=useState('')
  const [ready,setReady]=useState(false)
  const {tilt,grain,grey}=opts
  useEffect(()=>{
    let request,timer
    const desk=frame.current, paper=holder.current
    async function draw() {
      request?.abort()
      request=new AbortController()
      const signal=request.signal
      try {
        const src=await info.doc.getPage(page)
        signal.throwIfAborted()
        const size=src.getViewport({scale:1})
        const ratio=size.width/size.height
        const width=Math.max(1, Math.min(desk.clientWidth-36,(desk.clientHeight-36)*ratio))*zoom/100
        let canvas=document.createElement('canvas')
        await paintPage(src,canvas,width,signal,Math.max(1.4,devicePixelRatio||1))
        signal.throwIfAborted()
        if (kind==='scan') {
          // Small proof on screen. The export worker processes the full resolution.
          const w=canvas.width,h=canvas.height
          const output=document.createElement('canvas')
          output.width=w
          output.height=h
          const ctx=output.getContext('2d')
          const source=canvas.getContext('2d')
          const pixels=source.getImageData(0,0,w,h)
          texture(pixels.data,{grey,grain},page)
          source.putImageData(pixels,0,0)
          ctx.fillStyle='white'
          ctx.fillRect(0,0,w,h)
          const {scale}=placement(w,h,'actual',tilt)
          ctx.translate(w/2,h/2)
          ctx.rotate(-tilt*Math.PI/180)
          ctx.drawImage(canvas,-w*scale/2,-h*scale/2,w*scale,h*scale)
          canvas=output
        }
        canvas.setAttribute('role','img')
        canvas.setAttribute('aria-label',(kind==='scan'?'Scan preview ':'Original page ')+page)
        paper.style.width=width+'px'
        paper.style.height=width/ratio+'px'
        paper.replaceChildren(canvas)
        if (!ready) desk.scrollLeft=(desk.scrollWidth-desk.clientWidth)/2
        setReady(true)
        setError('')
      } catch(e) {
        if (!signal.aborted) setError(friendlyError(e,'Could not display this page. Try a smaller document.'))
      }
    }
    const observer=new ResizeObserver(()=>{clearTimeout(timer);timer=setTimeout(draw,55)})
    observer.observe(desk)
    return ()=>{observer.disconnect();clearTimeout(timer);request?.abort()}
  },[info,page,zoom,kind,tilt,grey,grain])

  function point(e) {
    const bounds=e.currentTarget.getBoundingClientRect()
    return {x:(e.clientX-bounds.left)/bounds.width,y:(e.clientY-bounds.top)/bounds.height}
  }
  function start(e) {
    if (pointer.current || pan || e.button!==0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    pointer.current={id:e.pointerId,from:point(e)}
    e.preventDefault()
  }
  function stop() {pointer.current=null;setDraft(null)}
  function change(e,finish) {
    if (pointer.current?.id!==e.pointerId) return
    const area=selection(pointer.current.from,point(e))
    const valid=area.right-area.left>=0.005 && area.bottom-area.top>=0.005
    if (finish) {stop();if(valid)update({area})}
    else if (valid) setDraft(area)
  }

  return <div role="region" aria-label={kind==='crop'?'Choose label area':'Scan preview'} ref={frame} tabIndex={0} className="stage">
    <div className="sheet"><div className="sec-paper">
      <div className="sec-source" ref={holder}/>
      {ready && kind==='crop' && <div className={'sec-layer pf-cuts'+(pan?' pan':'')}
        onPointerDown={start} onPointerMove={e=>change(e,false)} onPointerUp={e=>change(e,true)}
        onLostPointerCapture={stop} onPointerCancel={stop}>
        {regions({...opts,area:draft||opts.area}).map(({left,top,right,bottom},i)=>
          <div key={i} style={{left:left*100+'%',top:top*100+'%',width:(right-left)*100+'%',height:(bottom-top)*100+'%'}}>
            <span>{i+1}</span>
          </div>)}
      </div>}
    </div></div>
    {error ? <p className="reader-message" role="alert">{error}</p> :
      !ready && <p className="reader-message" role="status">Drawing page {page}…</p>}
  </div>
}

export default function Source({info,kind,opts,page,setPage,update}) {
  const [zoom,setZoom]=useState(100)
  const [pan,setPan]=useState(false)
  return <div className="reader-card glass sec-original" id="proof">
    <div className="document-bar"><div className="document-meta">
      <span className="file-symbol"><Icon name="file" size={22}/></span>
      <div className="min-w-0"><h2 title={info.name} dir="auto">{info.name}</h2>
        <p>{countLabel(info.count)} · {info.size} · {kind==='scan'?'Live preview':'Original'}</p></div>
    </div></div>
    <div className="reader-controls">
      <PageControl count={info.count} page={page} change={setPage}/>
      <span className="zoom-divider"/>
      <div className="reader-group">
        <button className="icon-button" aria-label="Zoom out" disabled={zoom<=50} onClick={()=>setZoom(zoom-25)}><Icon name="minus" size={18}/></button>
        <span className="percentage">{zoom}%</span>
        <button className="icon-button" aria-label="Zoom in" disabled={zoom>=400} onClick={()=>setZoom(zoom+25)}><Icon name="plus" size={18}/></button>
        <button className="fit" onClick={()=>setZoom(100)}>Fit</button>
      </div>
    </div>
    {kind==='ocr' ? <Sheet doc={info.doc} page={page} zoom={zoom}/> :
      <Paper key={page} {...{info,page,zoom,kind,opts,update,pan}}/>}
    {kind==='crop' && <div className="sec-tip pf-tip">
      <span>{pan?'Scroll to inspect the page.':'Drag around your labels or adjust the edges.'}</span>
      <button className="plain" onClick={()=>setPan(!pan)} aria-pressed={pan}>{pan?'Draw crop':'Pan'}</button>
    </div>}
    {kind==='scan' && <p className="sec-tip">Preview at screen resolution. Check the exported pages before downloading.</p>}
  </div>
}
