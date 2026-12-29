import React, { useRef, useState } from 'react'
import Icon from '../components/Icon'

export default function Signature({ useFile, busy }) {
  const pad = useRef(null), active = useRef(null)
  const [ink, setInk] = useState(false)
  const [error,setError] = useState('')
  function XY(event) {
    const canvas = pad.current, r = canvas.getBoundingClientRect()
    return [(event.clientX-r.left)*canvas.width/r.width,(event.clientY-r.top)*canvas.height/r.height]
  }
  function start(event) {
    if (event.button !== 0 || active.current !== null) return
    active.current = event.pointerId
    const ctx = pad.current.getContext('2d')
    pad.current.setPointerCapture(event.pointerId)
    ctx.beginPath()
    ctx.moveTo(...XY(event))
    ctx.lineWidth=5
    ctx.strokeStyle='#142b50'
    ctx.lineJoin='round'
    ctx.lineCap='round'
    setError('')
  }
  function draw(event) {
    if (active.current !== event.pointerId) return
    const ctx = pad.current.getContext('2d')
    ctx.lineTo(...XY(event))
    ctx.stroke()
    setInk(true)
  }
  function clear() {
    pad.current.getContext('2d').clearRect(0,0,720,240)
    setInk(false)
    setError('')
  }
  function accept() {
    // Trim transparent margins so short signatures remain legible.
    const ctx = pad.current.getContext('2d')
    const {data} = ctx.getImageData(0,0,720,240)
    let x=720,y=240,r=0,b=0
    for(let i=3;i<data.length;i+=4) if(data[i]){
      const col = Math.floor(i/4)%720, row = Math.floor(i/2880)
      x=Math.min(x,col); y=Math.min(y,row); r=Math.max(r,col); b=Math.max(b,row)
    }
    if(r<=x || b<=y){ setError('Draw your signature first.');return }
    const canvas = document.createElement('canvas')
    canvas.width=r-x+11
    canvas.height=b-y+11
    canvas.getContext('2d').drawImage(pad.current,5-x,5-y)
    canvas.toBlob(blob=>{
      if (blob) useFile(new File([blob],'Signature.png',{type:'image/png'}))
      else setError('Could not capture the drawing. Please try again.')
    },'image/png')
  }
  return <div className="pf-sign">
    <canvas width="720" height="240" aria-label="Draw your signature here" ref={pad}
      onPointerDown={start} onPointerMove={draw} onLostPointerCapture={()=>{active.current=null}}/>
    <div className="pf-row">
      <button className="plain" onClick={clear} disabled={!ink}>Clear pad</button>
      <button className="secondary" onClick={accept} disabled={!ink || busy}><Icon name="check" size={15}/>Use drawing</button>
    </div>
    {error && <p role="alert">{error}</p>}
  </div>
}
