import React, { useEffect, useRef, useState } from 'react'
import { friendlyError, paintPage } from '../lib/pdf'
import { boxes, clamp, frame, pathData, repeat, stroke, types } from './layout'

function Ink({ box:b }) {
  const { w,h,color,kind,opacity } = b
  const face = b.font.startsWith('Times') ? 'Times New Roman, serif' :
    b.font === 'Courier' ? 'Courier New, monospace' : 'Arial, sans-serif'
  if(kind==='shape'){
    const a=Math.min(w/2,h/2,16)
    return <g opacity={opacity/100} stroke={color} strokeWidth={b.thickness*b.scale} fill={b.filled?color:'none'}>
     {b.shape==='Rectangle'?<rect x={-w/2} y={-h/2} width={w} height={h}/>:b.shape==='Ellipse'?<ellipse rx={w/2} ry={h/2}/>:<>
      <line x1={-w/2} x2={w/2}/>{b.shape==='Arrow'&&<path fill="none" d={'M'+(w/2-a)+' '+a+'L'+w/2+' 0L'+(w/2-a)+' '+(-a)}/>}</>}
    </g>
  }
  if(kind==='link')return <g><title>{b.url}</title>
    <rect x={-w/2} y={-h/2} width={w} height={h} fill="#356dff1c" stroke="#356dff" strokeDasharray="4 3"/>
    {b.underline&&<line x1={-w/2} y1={h/2} x2={w/2} y2={h/2} strokeWidth={b.thickness} stroke={color}/>}
  </g>
  return <g opacity={opacity/100} fill={color}>
    {b.lines ? <>
      {kind === 'stamp' && <rect x={-w/2} y={-h/2} width={w} height={h} fill="none" stroke={color} strokeWidth={b.size*.075}/>}
      {b.lines.map((line,i)=><text key={i} x={line.x} y={line.y} fontSize={b.size}
        xmlSpace="preserve" fontWeight={b.font.includes('Bold') ? 'bold' : 'normal'}
        fontStyle={/Oblique|Italic/.test(b.font)?'italic':'normal'} textDecoration={b.underline?'underline':'none'} fontFamily={face} textLength={line.width || undefined} lengthAdjust="spacingAndGlyphs">{line.str}</text>)}
    </> : ['highlight','cover'].includes(kind) ? <rect x={-w/2} y={-h/2} width={w} height={h}/> :
    kind === 'pen' ? <path d={pathData(b.points)} fill="none" stroke={color} transform={'scale('+b.scale+')'}
      strokeLinecap="round" strokeLinejoin="round" strokeWidth={b.size/b.scale}/> :
    kind === 'note' ? <g><title>{b.text}</title>
      <rect x={-w/2} y={-h/2} width={w} height={h}/>
      <path d="M-6 -4H6 M-6 0H6 M-6 4H1" transform={'scale('+w/20+')'} stroke="#292921"/>
    </g> : <image href={b.asset.url} x={-w/2} y={-h/2} width={w} height={h}/>}
  </g>
}

export default function Paper({ runs,pickRun,info, number, zoom, layers, draft, selected, mode, onMove, onDraw, onSelect, settings, pan }) {
  const holder = useRef(null), svg = useRef(null), gesture = useRef(null)
  const [view,setView] = useState(null)
  const [error,setError] = useState('')
  const [ghost,setGhost] = useState(null)
  const [fit,setFit] = useState(420)
  const [hits,record]=useState([])
  useEffect(()=>{
    let alive=true
    record([])
    if(!runs?.length)return
    async function inspect(){
      const p=await info.doc.getPage(number),viewport=p.getViewport({scale:1})
      const items=(await p.getTextContent()).items
      const matches=[]
      for(const r of runs){
        const list=items.filter(t=>t.str===r.text)
        if(list.length!==1||runs.filter(other=>other.text===r.text).length!==1)continue
        const t=list[0],[x,y]=viewport.convertToViewportPoint(t.transform[4],t.transform[5])
        const angle=Math.atan2(t.transform[1],t.transform[0])*180/Math.PI
        matches.push({x,y,angle:p.rotate-angle,w:t.width,h:t.height,r})
      }
      if(alive)record(matches)
    }
    inspect().catch(()=>{})
    return ()=>{alive=false}
  },[runs,info,number])
  const [loaded,setLoaded] = useState(false)
  const drawing = mode === 'pen' || mode === 'highlight'
  const canPlace = !repeat(mode) && !['form','replace'].includes(mode)

  useEffect(() => {
    const node = holder.current
    let active, timer, pdfPage
    function render() {
      active?.abort()
      active = new AbortController()
      const { signal } = active
      async function draw() {
        pdfPage = await info.doc.getPage(number)
        signal.throwIfAborted()
        const geometry = frame(pdfPage.view,pdfPage.rotate)
        const parent = node.closest('.pf-desk')
        const available = Math.min(parent.clientWidth-32, (parent.clientHeight-32)*geometry.w/geometry.h)
        const width = Math.max(100,Math.floor(available))*zoom/100
        setView(geometry)
        setFit(width)
        const canvas = document.createElement('canvas')
        canvas.setAttribute('aria-label','Source page '+number)
        canvas.setAttribute('role','img')
        await paintPage(pdfPage,canvas,width,signal,Math.max(1.6,window.devicePixelRatio || 1))
        signal.throwIfAborted()
        node.replaceChildren(canvas)
        setLoaded(true)
        setError('')
      }
      draw().catch(err=>{ if(!signal.aborted) setError(friendlyError(err,'Cannot draw this page. Try another copy.')) })
    }
    const observer = new ResizeObserver(()=>{ clearTimeout(timer); timer=setTimeout(render,45) })
    observer.observe(node.closest('.pf-desk'))
    return () => { clearTimeout(timer); active?.abort(); observer.disconnect(); pdfPage?.cleanup() }
  },[info,number,zoom])

  function point(e) {
    const rect = svg.current.getBoundingClientRect()
    return [clamp((e.clientX-rect.left)/rect.width,0,1)*view.w,clamp((e.clientY-rect.top)/rect.height,0,1)*view.h]
  }

  function start(e, item,resize=false) {
    if (!view || !loaded || e.button !== 0 || gesture.current) return
    if (item) e.stopPropagation()
    if (item && repeat(item.kind)) { if (item.id) onSelect(item); return }
    if (!item && !canPlace) return
    const [x,y] = point(e)
    const type = resize?'resize':item ? 'move' : drawing ? mode : 'place'
    const origin = item ? boxes(item,view,number)[0] : null
    gesture.current = { type, item, origin, id:e.pointerId, x, y, dx:origin ? origin.cx-x : 0, dy:origin ? origin.cy-y : 0, points:[[x,y]] }
    svg.current.setPointerCapture(e.pointerId)
    e.preventDefault()
  }

  function update(e, finish=false) {
    const g = gesture.current
    if (!g || g.id !== e.pointerId) return
    const [x,y] = point(e)
    let mark
    if (g.type==='resize'){
      const {cx,cy,w,h}=g.origin
      const k=Math.hypot(x-cx,y-cy)/Math.max(1,Math.hypot(w/2,h/2))
      const box=['shape','cover','link','highlight'].includes(g.item.kind)
      mark={...g.item,size:clamp(Math.round(g.item.size*k),3,box?600:['image','sign'].includes(g.item.kind)?100:96)}
      if(box)mark.width=clamp(Math.round(g.item.width*k*10)/10,1,100)
    } else if (g.type === 'pen') {
      const last = g.points.at(-1)
      if (Math.hypot(x-last[0],y-last[1]) > .35) g.points.push([x,y])
      if (g.points.length > 1) mark = stroke(g.points,{...settings,kind:'pen',pages:[number],page:number},view)
    } else if (g.type === 'highlight') {
      const single = Math.abs(x-g.x)<3 && Math.abs(y-g.y)<3
      mark = { ...settings, page:number, pages:[number], x:(single ? x : (g.x+x)/2)/view.w,
        y:(single ? y : (g.y+y)/2)/view.h, width:single ? settings.width : Math.max(.5,Math.abs(x-g.x)*100/view.w),
        size:single || Math.abs(y-g.y)<3 ? settings.size : Math.abs(y-g.y) }
    } else {
      mark = { ...(g.item || draft || settings), x:clamp((x+g.dx)/view.w,0,1), y:clamp((y+g.dy)/view.h,0,1) }
    }
    if (!finish) { if (mark?.pages) setGhost(mark); return }
    setGhost(null)
    gesture.current = null
    if (g.type === 'pen' || g.type === 'highlight') {
      if (mark) onDraw(mark)
    } else if (g.item?.id && Math.hypot(x-g.x,y-g.y)<2) onSelect(g.item)
    else if (mark) onMove(mark,g.type === 'move')
  }

  const moving = ghost || draft
  const visible = layers.filter(item=>item.id !== moving?.id)
  if (moving) visible.push(moving)
  return <div className="pf-desk" tabIndex={0} role="region" aria-label="Editable page">
    <div className="pf-mat">
      <div className="pf-sheet" style={{width:fit,aspectRatio:view ? view.w+'/'+view.h : '3/4'}}>
        <div className="pf-render" ref={holder}/>
        {view && loaded && <svg ref={svg} className={'pf-overlay' + (pan ? ' is-panning' : canPlace ? ' can-place' : '')}
          role="group" aria-label="Page edits" viewBox={'0 0 '+view.w+' '+view.h}
          onPointerDown={e=>start(e,null)} onPointerMove={e=>update(e)} onPointerUp={e=>update(e,true)}
          onPointerCancel={()=>{gesture.current=null;setGhost(null)}}
          onLostPointerCapture={()=>{gesture.current=null;setGhost(null)}}>
          {hits.map(({x,y,w,h,angle,r})=><rect key={r.key} width={w} height={h*1.23} x="0" y={-h}
            transform={'translate('+x+' '+y+') rotate('+angle+')'} fill="#3872ff10" stroke="#306afa" strokeWidth="1"
            vectorEffect="non-scaling-stroke" style={{cursor:'text'}} onPointerDown={e=>{e.stopPropagation();pickRun(r)}}><title>{r.text}</title></rect>)}
          {visible.flatMap(item=>boxes(item,view,number).map((b,i)=>{
            const focus = (selected && item.id===selected) || item===moving
            return <g key={(item.id || 'draft')+'-'+i} transform={'translate('+b.cx+' '+b.cy+') rotate('+b.angle+')'}
              style={{ cursor:repeat(item.kind) ? 'pointer' : 'move', mixBlendMode:b.kind==='highlight' ? 'multiply' : undefined }}
              onPointerDown={e=>start(e,item)}>
              <title>{item.kind==='note' ? item.text : types[item.kind]}</title>
              <Ink box={b}/>
              <rect x={-b.w/2-2} y={-b.h/2-2} width={b.w+4} height={b.h+4} fill="transparent"
                vectorEffect="non-scaling-stroke" stroke={focus ? '#694bff' : 'none'} strokeWidth="1.6" strokeDasharray="5 3"/>
              {focus&&!repeat(item.kind)&&item.kind!=='pen'&&<circle cx={b.w/2} cy={b.h/2} r={Math.max(5,8*view.w/fit)}
                fill="#5f41ed" stroke="white" strokeWidth={1.5} style={{cursor:'nwse-resize'}} onPointerDown={e=>start(e,item,true)}/>}
            </g>
          }))}
        </svg>}
        {!loaded && !error && <p role="status">Rendering page {number}…</p>}
        {error && <p role="alert">{error}</p>}
      </div>
    </div>
  </div>
}
