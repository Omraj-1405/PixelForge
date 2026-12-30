import React from 'react'
import Icon from '../components/Icon'
import { countLabel } from '../lib/organise'
import { bottomHalf, topHalf, whole, resolutions, defaultOptions, layouts } from './settings'

function Batch({sources,index,choose,discard,add,move}) {
  return <section className="pf-batch" aria-label="Batch files">
    <div className="sec-row"><h2>{countLabel(sources.length,'PDF')}</h2>
      <button onClick={add} className="plain"><Icon name="plus" size={15}/> Add PDFs</button></div>
    <div className="pf-files">
      {sources.map((source,i)=><div key={source.id} className="pf-file">
        <button onClick={()=>choose(i)} aria-pressed={i===index} title={source.name}>
          <img alt="" src={source.image}/><span dir="auto">{source.name}</span></button>
        <button className="icon-button" aria-label={'Move PDF '+(i+1)+' earlier'} disabled={!i} onClick={()=>move(i,i-1)}><Icon name="up" size={15}/></button>
        <button className="icon-button" aria-label={'Move PDF '+(i+1)+' later'} disabled={i===sources.length-1} onClick={()=>move(i,i+1)}><Icon name="up" className="pf-flip" size={15}/></button>
        <button className="icon-button" aria-label={'Remove PDF '+(i+1)} onClick={()=>discard(i)}><Icon name="close" size={16}/></button>
      </div>)}
    </div>
  </section>
}

function Cuts({opts,update}) {
  const {area}=opts
  function adjust(key,value) {
    const limit={left:area.right-.005, top:area.bottom-.005, right:area.left+.005, bottom:area.top+.005}
    const edge=['left','top'].includes(key)?Math.min(value,limit[key]):Math.max(value,limit[key])
    update({area:{...area,[key]:edge}})
  }
  return <>
    <div>
      <div className="sec-row"><strong>Label area</strong><span className="sec-badge">All files</span></div>
      <div className="angle-choices pf-presets">
        {[[whole,'Full'],[topHalf,'Top half'],[bottomHalf,'Bottom half']].map(([box,name])=>
          <button key={name} onClick={()=>update({area:box})} aria-pressed={Object.keys(box).every(k=>box[k]===area[k])}>{name}</button>)}
      </div>
    </div>
    <details className="pf-details"><summary>Adjust edges</summary>
      <div className="sec-edges">
        {['left','right','top','bottom'].map(key=><label key={key}><span>{key}</span>
          <output>{Math.round(area[key]*1000)/10}%</output>
          <input type="range" aria-label={key+' edge'} min="0" max="100" step=".1" value={area[key]*100}
            onChange={e=>adjust(key,Number(e.target.value)/100)}/>
        </label>)}
      </div>
    </details>
    <label>Labels in selection
      <select value={opts.grid} onChange={e=>update({grid:e.target.value})}>
        {Object.entries(layouts).map(([id,[x,y]])=><option key={id} value={id}>
          {id==='1x1'?'One label':x+' across × '+y+' down · '+(x*y)+' labels'}</option>)}
      </select>
    </label>
    <label>Sort by
      <select value={opts.sort||'File order'} onChange={e=>update({sort:e.target.value})}>
        {['File order','SKU','Order ID','AWB','ASIN','PIN code'].map(text=><option key={text}>{text}</option>)}
      </select>
    </label>
    <small>Sorting uses readable text. Unmatched labels come last.</small>
    <label>Paper size
      <select value={opts.stock} onChange={e=>update({stock:e.target.value,bundle:"combined"})}>
        <option value="actual">Keep cropped size</option>
        <option value="4x6">4 × 6 in · Portrait</option>
        <option value="6x4">6 × 4 in · Landscape</option>
        <option value="a4">A4 · One label</option>
        <option value="a42">A4 · Two labels</option>
        <option value="a44">A4 · Four labels</option>
        <option value="a6">A6 · 105 × 148 mm</option>
      </select>
    </label>
    <label>Save as
      <select value={opts.bundle} onChange={e=>update({bundle:e.target.value})}>
        <option value="combined">One PDF for all labels</option>
        <option disabled={["a42","a44"].includes(opts.stock)} value="zip">Separate PDFs in a ZIP</option>
      </select>
    </label>
  </>
}

function Recognition({opts,update}) {
  return <>
    <label>Printed language
      <select value={opts.language} onChange={e=>update({language:e.target.value})}>
        <option value="eng">English</option><option value="hin">Hindi · हिन्दी</option>
        <option value="eng+hin">English + Hindi</option>
      </select>
    </label>
    <label>Text layout
      <select value={opts.layout} onChange={e=>update({layout:e.target.value})}>
        <option value="3">Automatic</option><option value="6">One text block</option>
        <option value="11">Scattered words</option>
      </select>
    </label>
    <p>Use upright pages. For short lines and signs try Scattered words.</p>
  </>
}

function Scan({opts,update}) {
  return <>
    <label className="pf-slider">Tilt <output>{opts.tilt}°</output>
      <input type="range" aria-label="Tilt" min="-5" max="5" step="0.1" value={opts.tilt} onChange={e=>update({tilt:Number(e.target.value)})}/>
    </label>
    <label className="pf-slider">Grain <output>{opts.grain}</output>
      <input type="range" aria-label="Grain" min="0" max="50" value={opts.grain} onChange={e=>update({grain:Number(e.target.value)})}/>
    </label>
    <label className="sec-check"><input type="checkbox" checked={opts.grey} onChange={e=>update({grey:e.target.checked,bw:false})}/>Greyscale</label>
    <label className="sec-check"><input type="checkbox" checked={!!opts.bw} onChange={e=>update({bw:e.target.checked,grey:true})}/>Black and white</label>
    <p>Pages shrink slightly when tilted so nothing is cut off. Set both sliders to zero for a clean, flat copy.</p>
  </>
}

export default function Options({kind,opts,update,batch,total,issue,submit}) {
  const crop=kind==='crop', ocr=kind==='ocr'
  return <aside aria-label="Tool options" className="glass sec-card sec-stack">
    {crop && <Batch {...batch}/>}
    <div className="sec-row">
      <h2>{crop?'Crop options':ocr?'Recognition':'Scan effect'}</h2>
      <button className="plain" onClick={()=>update(defaultOptions(kind))}>Reset options</button>
    </div>
    {crop?<Cuts {...{opts,update}}/>:ocr?<Recognition {...{opts,update}}/>:<Scan {...{opts,update}}/>}
    <div className="pf-fields">
      <label>{batch.sources.length>1?'Pages in each PDF':'Pages'}
        <input type="text" value={opts.range} placeholder="All pages" onChange={e=>update({range:e.target.value})}/>
      </label>
      <label>Resolution
        <select value={opts.dpi} onChange={e=>update({dpi:Number(e.target.value)})}>
          {resolutions[kind].map(q=><option key={q} value={q}>{q} dpi</option>)}
        </select>
      </label>
    </div>
    <p className="pf-range">Leave blank for all pages, or enter a range such as 1, 3-5. Only selected pages are exported.</p>
    {issue ? <p role="alert" className="sec-warning">{issue}</p> :
      <div className="sec-row pf-estimate"><strong>{countLabel(total,crop?'label':'page')}</strong>
        <span>{crop && opts.bundle==='zip'?'ZIP archive':ocr?'Searchable PDF + TXT':'Image-only PDF'}</span></div>}
    <button className="primary" disabled={!!issue} onClick={submit}><Icon name="eye" size={18}/>
      {crop?'Preview labels':ocr?'Recognise text':'Preview scanned PDF'}</button>
    <button className="plain pf-jump" onClick={()=>document.getElementById('proof').scrollIntoView({block:'start'})}>View page <Icon name="up" size={14}/></button>
    <p className="sec-advice">{crop?'The same cut applies to every selected page. Check each label and test the barcodes before printing.':
      ocr?'The new PDF contains page images and a searchable text layer. Recognition can make mistakes. Always check names and numbers.':
      'This creates an image-only copy. Text selection, links and editable fields are lost. Grain can increase file size.'}</p>
  </aside>
}
