import React, { useEffect, useRef, useState } from 'react'
import { paintPage, friendlyError } from '../lib/pdf'
import Icon from '../components/Icon'
import { rectangle } from './settings'

export function RedactionSheet({info,page,zoom,marks,add,select,selected,pan}) {
  const desk=useRef(null),paper=useRef(null),gesture=useRef(null)
  const [draft,setDraft]=useState(null)
  const [ready,setReady]=useState(false)
  const [error,setError]=useState('')
  useEffect(()=>{
    let controller, timer, source
    const frame=desk.current
    const holder=paper.current
    function resize() {
      controller?.abort()
      controller=new AbortController()
      const {signal}=controller
      async function draw() {
        source=await info.doc.getPage(page)
        signal.throwIfAborted()
        const size=source.getViewport({scale:1})
        const width=Math.max(1,Math.min(frame.clientWidth-36,(frame.clientHeight-36)*size.width/size.height))*zoom/100
        const canvas=document.createElement('canvas')
        await paintPage(source,canvas,width,signal,Math.max(1.75,devicePixelRatio || 1))
        signal.throwIfAborted()
        canvas.setAttribute('aria-label','PDF page '+page)
        canvas.setAttribute('role','img')
        // Match the overlay to the logical page, irrespective of pixel density.
        holder.style.width=width+'px'
        holder.style.height=(width*size.height/size.width)+'px'
        holder.replaceChildren(canvas)
        frame.scrollLeft=(frame.scrollWidth-frame.clientWidth)/2
        setError('')
        setReady(true)
      }
      draw().catch(err=>{if(!signal.aborted)setError(friendlyError(err,'The page could not be drawn. Try a smaller document.'))})
    }
    const observer=new ResizeObserver(()=>{clearTimeout(timer);timer=setTimeout(resize,45)})
    observer.observe(frame)
    return ()=>{observer.disconnect();clearTimeout(timer);controller?.abort();source?.cleanup()}
  },[info,page,zoom])

  function point(e) {
    const rect=e.currentTarget.getBoundingClientRect()
    return {x:(e.clientX-rect.left)/rect.width,y:(e.clientY-rect.top)/rect.height}
  }
  function start(e) {
    if (pan || gesture.current || e.button!==0 || !ready) return
    e.currentTarget.setPointerCapture(e.pointerId)
    gesture.current={id:e.pointerId,from:point(e)}
    e.preventDefault()
  }
  function cancel() { gesture.current=null;setDraft(null) }
  function move(e,finish=false) {
    const drawing=gesture.current
    if (drawing?.id!==e.pointerId) return
    const box=rectangle(page,drawing.from,point(e))
    if(!finish){setDraft(box);return}
    cancel()
    if (box.right>box.left && box.bottom>box.top) add(box)
  }
  const visible=marks.filter(m=>m.page===page)
  if (draft) visible.push(draft)
  return <div className="stage sec-stage" ref={desk} role="region" tabIndex={0} aria-label="Redaction page">
    <div className="sheet"><div className="sec-paper">
      <div className="sec-source" ref={paper}/>
      {ready && <div aria-label="Draw a redaction" role="group" className={'sec-layer'+(pan?' pan':'')}
        onPointerDown={start} onPointerMove={e=>move(e)} onPointerUp={e=>move(e,true)}
        onPointerCancel={cancel} onLostPointerCapture={cancel}>
        {visible.map(box=><span key={box.id || 'pending'} className={'sec-mask'+(selected===box.id?' active':'')}
          onPointerDown={e=>{if(box.id && !pan){e.stopPropagation();select(box.id)}}}
          style={{left:box.left*100+'%',top:box.top*100+'%',width:(box.right-box.left)*100+'%',height:(box.bottom-box.top)*100+'%'}}/>)}
      </div>}
    </div></div>
    {error && <p role="alert" className="reader-message">{error}</p>}
    {!ready&&!error && <p role="status" className="reader-message">Drawing page {page}…</p>}
  </div>
}

export function RedactionControls({page,marks,add,select,selected,pan,setPan,history,dispatch,dpi,setDpi,review,setReview}) {
  const active=marks.find(m=>m.id===selected && m.page===page)
  function adjust(key,value) {
    const box={...active,[key]:value/100}
    if (box.left>=box.right || box.top>=box.bottom) return
    dispatch({type:'put',layer:box})
  }
  return <>
    <div className="sec-row">
      <h2>Redaction areas</h2>
      <span className="sec-badge">{marks.length} total</span>
    </div>
    <p>Cover each private detail with extra space around the edges. Check every page for repeated details.</p>
    <div className="angle-choices">
      <button aria-pressed={!pan} onClick={()=>setPan(false)}><Icon name="redact" size={16}/>Mark</button>
      <button aria-pressed={pan} onClick={()=>setPan(true)}>Pan</button>
    </div>
    <button className="secondary" onClick={()=>add({page,left:.25,top:.45,right:.75,bottom:.55})}>
      <Icon name="plus" size={16}/>Add area with sliders
    </button>
    <div className="sec-row sec-history">
      <button disabled={!history.past.length} onClick={()=>dispatch({type:'undo'})}><Icon name="undo" size={15}/>Undo</button>
      <button disabled={!history.future.length} onClick={()=>dispatch({type:'redo'})}><Icon name="undo" size={15} className="sec-mirror"/>Redo</button>
    </div>
    {!!marks.length && <div className="sec-list" role="group" aria-label="Marked areas">
      {marks.map((m,i)=><div key={m.id} className="sec-row">
        <button className="sec-area" aria-pressed={m.id===active?.id} onClick={()=>select(m.id)}>Area {i+1} · Page {m.page}</button>
        <button aria-label={'Remove area '+(i+1)} className="icon-button" onClick={()=>dispatch({type:'delete',id:m.id})}><Icon name="remove" size={16}/></button>
      </div>)}
    </div>}
    {active && <fieldset className="sec-edges"><legend>Adjust selected area</legend>
      {['left','right','top','bottom'].map(key=><label key={key}>
        <span>{key}</span><output>{Math.round(active[key]*1000)/10}%</output>
        <input type="range" aria-label={key+' edge'} min="0" max="100" step=".1" value={active[key]*100}
          onChange={e=>adjust(key,Number(e.target.value))}/>
      </label>)}
    </fieldset>}
    <label>Page quality
      <select value={dpi} onChange={e=>{setReview(false);setDpi(Number(e.target.value))}}>
        <option value="96">96 dpi · Lower memory</option>
        <option value="144">144 dpi · Standard</option>
        <option value="216">216 dpi · Fine detail</option>
      </select>
    </label>
    <p className="sec-advice">Every page becomes a picture. Masks replace the pixels beneath them. Text selection, links, editable fields, attachments and comments are lost. Visible data outside masks can still be read.</p>
    <label className="sec-check"><input type="checkbox" checked={review} onChange={e=>setReview(e.target.checked)}/>I checked the areas and want an image-only copy.</label>
  </>
}
